package com.nawakai.fsw.screens

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.VolumeOff
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Keyboard
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.MicOff
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.NotificationsOff
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.nawakai.fsw.NawakApiClient
import com.nawakai.fsw.components.NawakVoiceOrb
import com.nawakai.fsw.components.VoiceAudioBands
import com.nawakai.fsw.components.collectMicAudioBands
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.PersonalityMode
import com.nawakai.fsw.state.VoiceOrbMode
import com.nawakai.fsw.state.VoiceOrbThemePreset
import com.nawakai.fsw.theme.NawakLauncherPalette
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun VoiceLiveScreen(
    serverUrl: String,
    lanAccessEnabled: Boolean,
    lanServerUrl: String,
    personality: PersonalityMode,
    language: LanguageCode,
    workspaceBrief: String,
    palette: NawakLauncherPalette,
    orbTheme: VoiceOrbThemePreset,
    onOrbThemeChange: (VoiceOrbThemePreset) -> Unit,
    onSpeakText: (String) -> Unit,
    onStopSpeech: () -> Unit,
    onSendToChat: (String) -> Unit,
    onDispatchAction: (targetMode: String, actionType: String, actionPrompt: String) -> Unit,
    onClose: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var orbMode by rememberSaveable { mutableStateOf(VoiceOrbMode.IDLE) }
    var muted by rememberSaveable { mutableStateOf(false) }
    var ttsEnabled by rememberSaveable { mutableStateOf(true) }
    var liveUpdatesPinned by rememberSaveable { mutableStateOf(true) }
    var showKeyboardInput by rememberSaveable { mutableStateOf(false) }
    var voiceDraft by rememberSaveable { mutableStateOf("") }
    var transcript by rememberSaveable { mutableStateOf("") }
    var replyText by rememberSaveable { mutableStateOf("") }
    var dispatchBanner by remember { mutableStateOf<Triple<String, String, String>?>(null) }
    var audioBands by remember { mutableStateOf(VoiceAudioBands()) }

    var hasMicPerm by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        )
    }

    val micPermLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasMicPerm = granted
        if (granted) {
            muted = false
            orbMode = VoiceOrbMode.LISTENING
        }
    }

    LaunchedEffect(orbMode, muted, hasMicPerm) {
        val listenActive = hasMicPerm && !muted && (orbMode == VoiceOrbMode.LISTENING || orbMode == VoiceOrbMode.SPEAKING)
        collectMicAudioBands(context = context, active = listenActive) { bands ->
            audioBands = bands
        }
    }

    fun submitLiveTurn(raw: String) {
        val clean = raw.trim()
        if (clean.isEmpty()) return
        transcript = clean
        orbMode = VoiceOrbMode.THINKING
        scope.launch {
            val res = NawakApiClient.sendLiveTurn(
                baseUrlRaw = serverUrl,
                lanEnabled = lanAccessEnabled,
                lanUrlRaw = lanServerUrl,
                transcript = clean,
                personality = personality,
                language = language,
                workspaceBrief = workspaceBrief
            )
            if (res.ok && res.reply.isNotBlank()) {
                replyText = res.reply
                orbMode = VoiceOrbMode.SPEAKING
                if (ttsEnabled) onSpeakText(res.reply)
                if ((res.targetMode == "ngobrol" || res.targetMode == "studio") && res.actionPrompt.isNotBlank()) {
                    val action = Triple(res.targetMode, res.actionType, res.actionPrompt)
                    dispatchBanner = action
                    delay(750)
                    onDispatchAction(action.first, action.second, action.third)
                }
            } else {
                replyText = res.error ?: "Koneksi suara siap dilanjutkan lewat NawakNgobrol."
                orbMode = VoiceOrbMode.IDLE
            }
        }
    }

    val bgBrush = Brush.verticalGradient(
        listOf(
            Color(0xFF0A0913),
            Color(0xFF141129),
            Color(0xFF07070D)
        )
    )

    val isActiveSession = orbMode != VoiceOrbMode.IDLE

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(bgBrush)
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 18.dp, vertical = 12.dp)
        ) {
            // Top Bar: Back + Live Updates Toggle + Speaker Mute
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Surface(
                    onClick = {
                        onStopSpeech()
                        onClose()
                    },
                    shape = CircleShape,
                    color = Color.White.copy(alpha = 0.08f),
                    contentColor = Color.White,
                    modifier = Modifier.size(42.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Tutup", modifier = Modifier.size(20.dp))
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Surface(
                        onClick = { liveUpdatesPinned = !liveUpdatesPinned },
                        shape = CircleShape,
                        color = if (liveUpdatesPinned) Color(0xFF6D28D9).copy(alpha = 0.35f) else Color.White.copy(alpha = 0.08f),
                        contentColor = Color.White
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                        ) {
                            Icon(
                                if (liveUpdatesPinned) Icons.Outlined.Notifications else Icons.Outlined.NotificationsOff,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp)
                            )
                            Text("NawakLive", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    Surface(
                        onClick = {
                            ttsEnabled = !ttsEnabled
                            if (!ttsEnabled) onStopSpeech()
                        },
                        shape = CircleShape,
                        color = Color.White.copy(alpha = 0.08f),
                        contentColor = Color.White,
                        modifier = Modifier.size(40.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                if (ttsEnabled) Icons.AutoMirrored.Outlined.VolumeUp else Icons.AutoMirrored.Outlined.VolumeOff,
                                contentDescription = "Suara TTS",
                                modifier = Modifier.size(19.dp)
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(10.dp))

            // Theme presets row
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                VoiceOrbThemePreset.entries.forEach { preset ->
                    val sel = preset == orbTheme
                    Surface(
                        onClick = { onOrbThemeChange(preset) },
                        shape = CircleShape,
                        color = if (sel) palette.orb1.copy(alpha = 0.30f) else Color.White.copy(alpha = 0.07f),
                        border = BorderStroke(1.dp, if (sel) palette.orb1 else Color.White.copy(alpha = 0.14f))
                    ) {
                        Text(
                            text = preset.label,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = Color.White,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Center 3D Audio-Reactive VoiceOrb
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.weight(1f)
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    NawakVoiceOrb(
                        amplitude = audioBands.volume,
                        bands = audioBands,
                        mode = orbMode,
                        orbTheme = orbTheme,
                        speaking = orbMode == VoiceOrbMode.SPEAKING,
                        muted = muted,
                        palette = palette,
                        size = 248.dp
                    )

                    Spacer(Modifier.height(14.dp))

                    if (!isActiveSession) {
                        // Mockup 06 Idle State
                        Text(
                            text = "How May I Assist You Today ?",
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            textAlign = TextAlign.Center
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = "Ask Anything",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Color.White.copy(alpha = 0.72f)
                        )
                    } else {
                        // Mockup 06 Listening / Speaking State
                        if (transcript.isNotBlank() || replyText.isNotBlank()) {
                            Text(
                                text = replyText.ifBlank { transcript },
                                style = MaterialTheme.typography.bodyMedium,
                                color = Color.White.copy(alpha = 0.88f),
                                textAlign = TextAlign.Center,
                                maxLines = 4,
                                modifier = Modifier.padding(horizontal = 16.dp)
                            )
                            Spacer(Modifier.height(10.dp))
                        }

                        // Reactive Audio Equalizer Waveform Bars
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.height(30.dp)
                        ) {
                            val bars = 12
                            for (i in 0 until bars) {
                                val factor = if (i % 3 == 0) audioBands.bass else if (i % 2 == 0) audioBands.mid else audioBands.treble
                                val h = (8 + (factor * 22f).roundToInt()).coerceIn(6, 30)
                                Box(
                                    modifier = Modifier
                                        .width(4.dp)
                                        .height(h.dp)
                                        .clip(CircleShape)
                                        .background(palette.orb1.copy(alpha = 0.85f))
                                )
                            }
                        }

                        dispatchBanner?.let { (mode, actionType, prompt) ->
                            Spacer(Modifier.height(8.dp))
                            Surface(
                                onClick = { onDispatchAction(mode, actionType, prompt) },
                                shape = CircleShape,
                                color = palette.orb1.copy(alpha = 0.25f),
                                border = BorderStroke(1.dp, palette.orb1)
                            ) {
                                Text(
                                    text = if (mode == "studio") "Buka di NawakStudio..." else "Eksekusi di NawakNgobrol...",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White,
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                                )
                            }
                        }
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = when (orbMode) {
                                VoiceOrbMode.LISTENING -> "I'm Listening"
                                VoiceOrbMode.THINKING -> "Thinking..."
                                VoiceOrbMode.SPEAKING -> "Nawak Speaking..."
                                VoiceOrbMode.IDLE -> ""
                            },
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = palette.orb1
                        )
                    }
                }
            }

            AnimatedVisibility(visible = showKeyboardInput) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 12.dp)
                ) {
                    OutlinedTextField(
                        value = voiceDraft,
                        onValueChange = { voiceDraft = it },
                        singleLine = true,
                        placeholder = { Text("Ketik ke NawakLive...", color = Color.White.copy(alpha = 0.6f)) },
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedTextColor = Color.White,
                            unfocusedTextColor = Color.White,
                            focusedBorderColor = palette.orb1,
                            unfocusedBorderColor = Color.White.copy(alpha = 0.25f)
                        ),
                        shape = CircleShape,
                        modifier = Modifier.weight(1f)
                    )
                    Surface(
                        onClick = {
                            val q = voiceDraft.trim()
                            if (q.isNotEmpty()) {
                                voiceDraft = ""
                                submitLiveTurn(q)
                            }
                        },
                        shape = CircleShape,
                        color = palette.orb1,
                        contentColor = Color.Black,
                        modifier = Modifier.size(46.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.ArrowUpward, contentDescription = "Kirim", modifier = Modifier.size(20.dp))
                        }
                    }
                }
            }

            // Bottom Action Bar: 2 buttons when Idle (Mic + Keyboard) OR 3 buttons when Listening/Speaking (Keyboard + Mic Halo + End X)
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 10.dp)
            ) {
                Surface(
                    onClick = { showKeyboardInput = !showKeyboardInput },
                    shape = CircleShape,
                    color = Color.White.copy(alpha = 0.10f),
                    contentColor = Color.White,
                    modifier = Modifier.size(52.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.Outlined.Keyboard, contentDescription = "Keyboard", modifier = Modifier.size(22.dp))
                    }
                }

                Spacer(Modifier.width(22.dp))

                // Glowing Purple Mic Button with pulsing halo ring when active
                val haloScale = if (isActiveSession && !muted) 1f + audioBands.volume * 0.22f else 1f
                Box(contentAlignment = Alignment.Center) {
                    if (isActiveSession && !muted) {
                        Box(
                            modifier = Modifier
                                .size(92.dp)
                                .scale(haloScale)
                                .clip(CircleShape)
                                .background(Color(0xFF8B5CF6).copy(alpha = 0.24f))
                                .border(1.5.dp, Color(0xFFC084FC).copy(alpha = 0.65f), CircleShape)
                        )
                    }
                    Surface(
                        onClick = {
                            if (!hasMicPerm) {
                                micPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
                            } else if (orbMode == VoiceOrbMode.IDLE) {
                                muted = false
                                orbMode = VoiceOrbMode.LISTENING
                            } else {
                                muted = !muted
                            }
                        },
                        shape = CircleShape,
                        color = if (muted) Color(0xFF3F3F46) else Color(0xFF7C3AED),
                        contentColor = Color.White,
                        shadowElevation = 10.dp,
                        modifier = Modifier.size(72.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = if (muted) Icons.Outlined.MicOff else Icons.Outlined.Mic,
                                contentDescription = "Mikrofon",
                                modifier = Modifier.size(30.dp)
                            )
                        }
                    }
                }

                if (isActiveSession) {
                    Spacer(Modifier.width(22.dp))
                    Surface(
                        onClick = {
                            if (transcript.isNotBlank()) {
                                onSendToChat(transcript)
                            } else {
                                orbMode = VoiceOrbMode.IDLE
                                onStopSpeech()
                            }
                        },
                        shape = CircleShape,
                        color = Color(0xFFEF4444).copy(alpha = 0.85f),
                        contentColor = Color.White,
                        modifier = Modifier.size(52.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.Close, contentDescription = "Akhiri", modifier = Modifier.size(22.dp))
                        }
                    }
                }
            }
        }
    }
}
