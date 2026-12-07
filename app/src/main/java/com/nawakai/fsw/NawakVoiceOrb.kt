package com.nawakai.fsw

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

data class VoiceAudioBands(
    val volume: Float = 0f,
    val bass: Float = 0f,
    val mid: Float = 0f,
    val treble: Float = 0f
)

private data class SpherePoint(
    val x: Float,
    val y: Float,
    val z: Float,
    val theta: Float,
    val phi: Float
)

private data class OrbKitColors(
    val core: Color,
    val mid: Color,
    val outer: Color,
    val highlight: Color
)

private fun buildSpherePoints(count: Int): List<SpherePoint> {
    val pts = ArrayList<SpherePoint>(count)
    val goldenAngle = (PI * (3.0 - sqrt(5.0))).toFloat()
    for (i in 0 until count) {
        val y = 1f - (i.toFloat() / (count - 1).toFloat()) * 2f
        val r = sqrt(max(0f, 1f - y * y))
        val theta = goldenAngle * i
        pts.add(
            SpherePoint(
                x = cos(theta) * r,
                y = y,
                z = sin(theta) * r,
                theta = theta,
                phi = acos(y.coerceIn(-1f, 1f))
            )
        )
    }
    return pts
}

/**
 * Samples live microphone PCM16 RMS amplitude [0f..1f] while active.
 */
suspend fun collectMicAmplitude(
    context: Context,
    active: Boolean,
    onAmplitude: (Float) -> Unit
) {
    collectMicAudioBands(context = context, active = active) { bands ->
        onAmplitude(bands.volume)
    }
}

/**
 * Samples live microphone PCM16 and splits energy into Bass / Mid / Treble / Volume bands
 * for 3D Fibonacci VoiceOrb reactivity.
 */
suspend fun collectMicAudioBands(
    context: Context,
    active: Boolean,
    onBands: (VoiceAudioBands) -> Unit
) {
    if (!active) {
        onBands(VoiceAudioBands())
        return
    }
    val hasPerm = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.RECORD_AUDIO
    ) == PackageManager.PERMISSION_GRANTED
    if (!hasPerm) {
        onBands(VoiceAudioBands())
        return
    }

    withContext(Dispatchers.IO) {
        val sampleRate = 16000
        val minBuf = AudioRecord.getMinBufferSize(
            sampleRate,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        ).coerceAtLeast(1024)

        var recorder: AudioRecord? = null
        try {
            recorder = AudioRecord(
                MediaRecorder.AudioSource.MIC,
                sampleRate,
                AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT,
                minBuf
            )
            if (recorder.state != AudioRecord.STATE_INITIALIZED) {
                return@withContext
            }
            recorder.startRecording()
            val buf = ShortArray(512)
            while (isActive) {
                val read = recorder.read(buf, 0, buf.size)
                if (read > 0) {
                    var sumSq = 0.0
                    var lpSum = 0.0
                    var hpSum = 0.0
                    var lpState = 0.0
                    var prev = 0.0
                    for (i in 0 until read) {
                        val norm = buf[i].toDouble() / 32768.0
                        sumSq += norm * norm
                        lpState += (norm - lpState) * 0.08
                        lpSum += lpState * lpState
                        val hp = norm - prev
                        hpSum += hp * hp
                        prev = norm
                    }
                    val rms = sqrt(sumSq / read)
                    val bassRms = sqrt(lpSum / read)
                    val trebleRms = sqrt(hpSum / read)

                    val vol = ((rms - 0.012) * 5.2).toFloat().coerceIn(0f, 1f)
                    val bass = ((bassRms - 0.008) * 6.4).toFloat().coerceIn(0f, 1f)
                    val treble = ((trebleRms - 0.006) * 5.4).toFloat().coerceIn(0f, 1f)
                    val mid = (vol * 0.65f + bass * 0.20f + treble * 0.25f).coerceIn(0f, 1f)

                    withContext(Dispatchers.Main) {
                        onBands(VoiceAudioBands(volume = vol, bass = bass, mid = mid, treble = treble))
                    }
                }
            }
        } catch (_: Throwable) {
            // Safe fallback when emulator/device blocks AudioRecord
        } finally {
            runCatching { recorder?.stop() }
            runCatching { recorder?.release() }
            withContext(Dispatchers.Main) {
                onBands(VoiceAudioBands())
            }
        }
    }
}

private fun orbColorsFor(preset: VoiceOrbThemePreset, palette: NawakLauncherPalette): OrbKitColors {
    return when (preset) {
        VoiceOrbThemePreset.LAVENDER_INDIGO -> OrbKitColors(
            core = Color(183, 141, 242),
            mid = Color(100, 75, 191),
            outer = Color(49, 31, 115),
            highlight = Color(240, 228, 255)
        )
        VoiceOrbThemePreset.DEEP_VIOLET_BLUE -> OrbKitColors(
            core = Color(104, 99, 242),
            mid = Color(70, 48, 217),
            outer = Color(21, 2, 89),
            highlight = Color(226, 224, 255)
        )
        VoiceOrbThemePreset.GOLDENROD_AMBER -> OrbKitColors(
            core = Color(217, 164, 7),
            mid = Color(191, 128, 10),
            outer = Color(217, 189, 139),
            highlight = Color(255, 244, 214)
        )
        VoiceOrbThemePreset.NEON_NEBULA -> OrbKitColors(
            core = Color(255, 92, 224),
            mid = Color(148, 78, 255),
            outer = Color(76, 201, 240),
            highlight = Color(255, 242, 255)
        )
        VoiceOrbThemePreset.AUTO -> OrbKitColors(
            core = palette.orb1,
            mid = palette.orb2,
            outer = palette.orb3,
            highlight = Color(244, 236, 255)
        )
    }
}

/**
 * Sound-reactive 3D Fibonacci Dotted-Mesh & Multi-Layer Harmonic Wave Orb
 * synchronized 1:1 with NawakAi voice-orb-kit.
 */
@Composable
fun NawakVoiceOrb(
    amplitude: Float,
    bands: VoiceAudioBands = VoiceAudioBands(volume = amplitude, bass = amplitude * 0.9f, mid = amplitude, treble = amplitude * 0.7f),
    mode: VoiceOrbMode? = null,
    orbTheme: VoiceOrbThemePreset = VoiceOrbThemePreset.AUTO,
    speaking: Boolean,
    muted: Boolean,
    palette: NawakLauncherPalette,
    size: Dp = 250.dp,
    modifier: Modifier = Modifier
) {
    val effectiveMode = mode ?: when {
        speaking -> VoiceOrbMode.SPEAKING
        muted -> VoiceOrbMode.IDLE
        else -> VoiceOrbMode.LISTENING
    }

    var simTime by remember { mutableFloatStateOf(0f) }
    var smoothVol by remember { mutableFloatStateOf(0.10f) }
    var smoothBass by remember { mutableFloatStateOf(0.10f) }
    var smoothMid by remember { mutableFloatStateOf(0.10f) }
    var smoothTreble by remember { mutableFloatStateOf(0.06f) }

    val smoothAmp by animateFloatAsState(
        targetValue = if (muted) 0f else max(amplitude, bands.volume).coerceIn(0f, 1f),
        animationSpec = tween(durationMillis = 70),
        label = "voiceOrbAmp"
    )

    val innerDots = remember { buildSpherePoints(780) }
    val midDots = remember { buildSpherePoints(520) }
    val outerDots = remember { buildSpherePoints(360) }
    val wavePath = remember { Path() }

    LaunchedEffect(effectiveMode, muted) {
        var lastNs = 0L
        while (true) {
            withFrameNanos { nowNs ->
                if (lastNs != 0L) {
                    val dt = ((nowNs - lastNs) / 1_000_000_000f).coerceIn(0.008f, 0.05f)
                    val speedMult = if (effectiveMode == VoiceOrbMode.THINKING) 1.65f else 1.0f
                    simTime += dt * speedMult

                    val sensitivity = 1.4f
                    val rawAmp = if (muted) 0f else smoothAmp

                    val targetVol: Float
                    val targetBass: Float
                    val targetMid: Float
                    val targetTreble: Float

                    when (effectiveMode) {
                        VoiceOrbMode.SPEAKING -> {
                            val gate = max(0f, sin(simTime * 1.15f) + 0.55f)
                            val syll = 0.38f * abs(sin(simTime * 6.8f)) +
                                0.25f * abs(sin(simTime * 11.3f + 1.1f)) +
                                0.15f * abs(cos(simTime * 17.0f))
                            val lvl = min(1f, max(rawAmp * sensitivity, gate * syll * 0.85f * sensitivity))
                            targetVol = lvl
                            targetBass = min(1f, lvl * 0.92f)
                            targetMid = min(1f, lvl * 1.05f)
                            targetTreble = min(1f, lvl * 0.65f)
                        }
                        VoiceOrbMode.THINKING -> {
                            val swirl = 0.24f + 0.14f * sin(simTime * 6.0f) * cos(simTime * 2.3f)
                            targetVol = swirl
                            targetBass = swirl * 0.85f
                            targetMid = swirl
                            targetTreble = 0.28f + 0.15f * sin(simTime * 8.5f)
                        }
                        VoiceOrbMode.LISTENING -> {
                            if (rawAmp > 0.015f) {
                                targetVol = min(1f, max(rawAmp, bands.volume) * sensitivity)
                                targetBass = min(1f, max(rawAmp * 0.9f, bands.bass) * sensitivity)
                                targetMid = min(1f, max(rawAmp, bands.mid) * sensitivity)
                                targetTreble = min(1f, max(rawAmp * 0.7f, bands.treble) * sensitivity)
                            } else {
                                val pulse = 0.14f + 0.09f * sin(simTime * 2.8f) + 0.05f * cos(simTime * 5.1f)
                                targetVol = pulse
                                targetBass = pulse
                                targetMid = pulse * 1.1f
                                targetTreble = 0.08f
                            }
                        }
                        VoiceOrbMode.IDLE -> {
                            val breath = 0.06f + 0.04f * sin(simTime * 1.4f)
                            targetVol = breath
                            targetBass = breath
                            targetMid = breath * 0.8f
                            targetTreble = 0.03f
                        }
                    }

                    val atk = 0.24f
                    val rel = 0.11f
                    smoothVol += (targetVol - smoothVol) * (if (targetVol > smoothVol) atk else rel)
                    smoothBass += (targetBass - smoothBass) * (if (targetBass > smoothBass) atk else rel)
                    smoothMid += (targetMid - smoothMid) * (if (targetMid > smoothMid) atk else rel)
                    smoothTreble += (targetTreble - smoothTreble) * (if (targetTreble > smoothTreble) atk else rel)
                }
                lastNs = nowNs
            }
        }
    }

    val colors = remember(orbTheme, palette) { orbColorsFor(orbTheme, palette) }

    Canvas(modifier = modifier.size(size)) {
        val cx = this.size.width * 0.5f
        val cy = this.size.height * 0.5f
        val minDim = this.size.minDimension
        val baseRadius = max(48f, minDim * 0.255f) * (1f + smoothBass * 0.14f)
        val ampScale = minDim / 320f
        val twoPi = (2.0 * PI).toFloat()

        // Radial ambient aura
        drawCircle(
            brush = Brush.radialGradient(
                colorStops = arrayOf(
                    0f to colors.core.copy(alpha = (0.28f + smoothVol * 0.22f).coerceIn(0f, 1f)),
                    0.5f to colors.mid.copy(alpha = (0.14f + smoothVol * 0.12f).coerceIn(0f, 1f)),
                    1f to Color.Transparent
                ),
                center = Offset(cx, cy),
                radius = baseRadius * 2.1f
            ),
            radius = baseRadius * 2.1f,
            center = Offset(cx, cy)
        )

        fun drawWaveShell(
            rBase: Float,
            amp: Float,
            t: Float,
            lobes: Int,
            phaseOff: Float,
            color: Color,
            strokeAlpha: Float,
            strokeWidth: Float,
            fillAlpha: Float
        ) {
            wavePath.reset()
            val steps = 120
            for (i in 0..steps) {
                val a = (i.toFloat() / steps.toFloat()) * twoPi
                val n1 = sin(a * lobes + t * 1.7f + phaseOff)
                val n2 = cos(a * (lobes + 2) - t * 1.3f + phaseOff * 1.7f) * 0.55f
                val n3 = sin(a * (lobes + 5) + t * 2.5f - phaseOff) * 0.25f
                val r = rBase + (n1 + n2 + n3) * amp
                val px = cx + cos(a) * r
                val py = cy + sin(a) * r
                if (i == 0) wavePath.moveTo(px, py) else wavePath.lineTo(px, py)
            }
            wavePath.close()

            if (fillAlpha > 0f) {
                drawPath(
                    path = wavePath,
                    brush = Brush.radialGradient(
                        colorStops = arrayOf(
                            0f to color.copy(alpha = fillAlpha.coerceIn(0f, 1f)),
                            0.7f to color.copy(alpha = (fillAlpha * 0.45f).coerceIn(0f, 1f)),
                            1f to Color.Transparent
                        ),
                        center = Offset(cx, cy),
                        radius = rBase + amp * 1.5f
                    ),
                    blendMode = BlendMode.Plus
                )
            }

            drawPath(
                path = wavePath,
                color = color.copy(alpha = strokeAlpha.coerceIn(0f, 1f)),
                style = Stroke(width = strokeWidth * ampScale, cap = StrokeCap.Round, join = StrokeJoin.Round),
                blendMode = BlendMode.Plus
            )
        }

        fun drawDottedShell(
            points: List<SpherePoint>,
            rBase: Float,
            amp: Float,
            t: Float,
            rotY: Float,
            rotX: Float,
            color: Color,
            dotSize: Float,
            alphaBase: Float
        ) {
            val cosY = cos(rotY)
            val sinY = sin(rotY)
            val cosX = cos(rotX)
            val sinX = sin(rotX)
            val denom = rBase + amp + 1f
            val rimDiv = max(1f, rBase * 0.95f)

            for (i in points.indices) {
                val p = points[i]
                val wave = sin(p.theta * 4f + t * 1.9f) * cos(p.phi * 3f - t * 1.4f) +
                    0.5f * sin(p.theta * 7f - t * 2.4f + p.phi * 5f)
                val r = rBase + wave * amp

                val px = p.x * r
                val py = p.y * r
                val pz = p.z * r

                val x1 = px * cosY - pz * sinY
                val z1 = pz * cosY + px * sinY
                val y2 = py * cosX - z1 * sinX
                val z2 = z1 * cosX + py * sinX

                val depth = (z2 / denom + 1f) * 0.5f
                val rim = max(0f, 1f - abs(z2) / rimDiv)
                val alpha = (alphaBase * (0.28f + depth * 0.52f + rim * 0.45f)).coerceIn(0f, 1f)
                val radiusPx = dotSize * ampScale * (0.65f + depth * 0.55f)

                drawCircle(
                    color = color.copy(alpha = alpha),
                    radius = radiusPx,
                    center = Offset(cx + x1, cy + y2),
                    blendMode = BlendMode.Plus
                )
            }
        }

        // Outer shell + 3D Fibonacci points
        drawWaveShell(
            rBase = baseRadius * (1.16f + smoothVol * 0.12f),
            amp = (9f + smoothBass * 20f + smoothMid * 8f) * ampScale,
            t = simTime * 0.85f,
            lobes = 6,
            phaseOff = 0.4f,
            color = colors.outer,
            strokeAlpha = 0.50f + smoothVol * 0.35f,
            strokeWidth = 1.8f,
            fillAlpha = 0.12f + smoothVol * 0.08f
        )
        drawDottedShell(
            points = outerDots,
            rBase = baseRadius * 1.12f,
            amp = (8f + smoothBass * 17f) * ampScale,
            t = simTime * 0.9f,
            rotY = simTime * 0.32f,
            rotX = simTime * 0.21f,
            color = colors.outer,
            dotSize = 1.35f,
            alphaBase = 0.38f + smoothVol * 0.30f
        )

        // Middle shell + 3D Fibonacci points
        drawWaveShell(
            rBase = baseRadius * (1.02f + smoothMid * 0.08f),
            amp = (7f + smoothMid * 19f + smoothTreble * 7f) * ampScale,
            t = simTime * 1.15f,
            lobes = 5,
            phaseOff = 2.1f,
            color = colors.mid,
            strokeAlpha = 0.62f + smoothVol * 0.35f,
            strokeWidth = 2.2f,
            fillAlpha = 0.17f + smoothVol * 0.10f
        )
        drawDottedShell(
            points = midDots,
            rBase = baseRadius * 0.98f,
            amp = (6f + smoothMid * 15f) * ampScale,
            t = simTime * 1.1f,
            rotY = -simTime * 0.42f,
            rotX = simTime * 0.28f,
            color = colors.mid,
            dotSize = 1.45f,
            alphaBase = 0.48f + smoothVol * 0.35f
        )

        // Core shell + 3D Fibonacci points
        drawWaveShell(
            rBase = baseRadius * (0.86f + smoothBass * 0.06f),
            amp = (5f + smoothVol * 16f + smoothTreble * 8f) * ampScale,
            t = simTime * 1.35f,
            lobes = 4,
            phaseOff = 4.2f,
            color = colors.core,
            strokeAlpha = 0.80f + smoothVol * 0.20f,
            strokeWidth = 2.6f,
            fillAlpha = 0.28f + smoothVol * 0.16f
        )
        drawDottedShell(
            points = innerDots,
            rBase = baseRadius * 0.84f,
            amp = (5f + smoothVol * 14f) * ampScale,
            t = simTime * 1.3f,
            rotY = simTime * 0.55f,
            rotX = -simTime * 0.30f,
            color = colors.core,
            dotSize = 1.55f,
            alphaBase = 0.58f + smoothVol * 0.35f
        )

        // Highlight rim crest
        drawWaveShell(
            rBase = baseRadius * (0.85f + smoothBass * 0.05f),
            amp = (4f + smoothVol * 13f) * ampScale,
            t = simTime * 1.35f,
            lobes = 4,
            phaseOff = 4.2f,
            color = colors.highlight,
            strokeAlpha = 0.42f + smoothVol * 0.50f,
            strokeWidth = 1.4f + smoothVol * 1.2f,
            fillAlpha = 0f
        )
    }
}
