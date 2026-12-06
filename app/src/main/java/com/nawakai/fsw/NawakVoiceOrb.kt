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
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Samples live microphone PCM16 RMS amplitude [0f..1f] while active.
 * Safely degrades to 0f if permission is absent or AudioRecord is unavailable.
 */
suspend fun collectMicAmplitude(
    context: Context,
    active: Boolean,
    onAmplitude: (Float) -> Unit
) {
    if (!active) {
        onAmplitude(0f)
        return
    }
    val hasPerm = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.RECORD_AUDIO
    ) == PackageManager.PERMISSION_GRANTED
    if (!hasPerm) {
        onAmplitude(0f)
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
                    for (i in 0 until read) {
                        val norm = buf[i].toDouble() / 32768.0
                        sumSq += norm * norm
                    }
                    val rms = sqrt(sumSq / read)
                    val scaled = ((rms - 0.012) * 5.2).toFloat().coerceIn(0f, 1f)
                    withContext(Dispatchers.Main) {
                        onAmplitude(scaled)
                    }
                }
            }
        } catch (_: Throwable) {
            // Safe fallback when emulator/device blocks AudioRecord
        } finally {
            runCatching { recorder?.stop() }
            runCatching { recorder?.release() }
            withContext(Dispatchers.Main) {
                onAmplitude(0f)
            }
        }
    }
}

private data class OrbWaveSpec(
    val scale: Float,
    val lobesA: Int,
    val lobesB: Int,
    val offset: Float,
    val color: Color,
    val alpha: Float,
    val strokePx: Float,
    val steps: Int
)

/**
 * Sound-reactive multi-layer undulating particle-mesh flower orb inspired by Image 5.
 */
@Composable
fun NawakVoiceOrb(
    amplitude: Float,
    speaking: Boolean,
    muted: Boolean,
    palette: NawakLauncherPalette,
    size: Dp = 250.dp,
    modifier: Modifier = Modifier
) {
    var phase by remember { mutableFloatStateOf(0f) }
    val smoothAmp by animateFloatAsState(
        targetValue = if (muted) 0.05f else amplitude.coerceIn(0f, 1f),
        animationSpec = tween(durationMillis = 80),
        label = "voiceOrbAmp"
    )

    LaunchedEffect(Unit) {
        var lastNs = 0L
        while (true) {
            withFrameNanos { nowNs ->
                if (lastNs != 0L) {
                    val dt = ((nowNs - lastNs) / 1_000_000_000f).coerceIn(0.008f, 0.05f)
                    val speakingBoost = if (speaking) 0.38f else 0f
                    val effAmp = if (muted) 0.05f else maxOf(smoothAmp, speakingBoost)
                    phase += dt * (1.05f + effAmp * 2.2f)
                }
                lastNs = nowNs
            }
        }
    }

    val layers = remember(palette) {
        listOf(
            OrbWaveSpec(1.18f, 5, 3, 0.0f, palette.orb2, 0.55f, 1.5f, 84),
            OrbWaveSpec(1.05f, 4, 6, 1.35f, palette.orb1, 0.72f, 1.8f, 96),
            OrbWaveSpec(0.93f, 6, 4, 2.55f, palette.orb3, 0.85f, 2.0f, 108),
            OrbWaveSpec(0.81f, 3, 5, 3.9f, palette.orb1, 0.90f, 2.2f, 84)
        )
    }

    Canvas(modifier = modifier.size(size)) {
        val cx = this.size.width / 2f
        val cy = this.size.height / 2f
        val speakingPulse = if (speaking && !muted) {
            (0.32f + 0.22f * sin(phase * 3.1f) + 0.12f * cos(phase * 4.7f)).coerceIn(0f, 1f)
        } else {
            0f
        }
        val activeAmp = if (muted) 0.05f else maxOf(smoothAmp, speakingPulse)
        val baseR = this.size.minDimension * 0.295f * (1f + activeAmp * 0.14f)

        // Outer ambient halo
        drawCircle(
            brush = Brush.radialGradient(
                colorStops = arrayOf(
                    0f to palette.orb3.copy(alpha = 0.30f + activeAmp * 0.22f),
                    0.45f to palette.orb1.copy(alpha = 0.22f + activeAmp * 0.14f),
                    0.75f to palette.orb2.copy(alpha = 0.10f + activeAmp * 0.08f),
                    1f to Color.Transparent
                ),
                center = Offset(cx, cy),
                radius = this.size.minDimension * 0.49f
            ),
            radius = this.size.minDimension * 0.49f,
            center = Offset(cx, cy)
        )

        val twoPi = (2.0 * PI).toFloat()

        layers.forEachIndexed { idx, layer ->
            val waveStrength = (0.065f + activeAmp * 0.18f) * (1f + idx * 0.06f)
            val xs = FloatArray(layer.steps)
            val ys = FloatArray(layer.steps)
            val path = Path()

            for (i in 0 until layer.steps) {
                val theta = (i.toFloat() / layer.steps.toFloat()) * twoPi
                val h1 = sin(theta * layer.lobesA + phase * (1.2f + idx * 0.18f) + layer.offset)
                val h2 = cos(theta * layer.lobesB - phase * (0.95f + idx * 0.14f) + layer.offset * 0.7f)
                val h3 = sin(theta * 2f + phase * 0.75f - idx)
                val r = baseR * layer.scale * (1f + waveStrength * (0.52f * h1 + 0.34f * h2 + 0.14f * h3))
                val px = cx + cos(theta) * r
                val py = cy + sin(theta) * r
                xs[i] = px
                ys[i] = py
                if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
            }
            path.close()

            drawPath(
                path = path,
                brush = Brush.radialGradient(
                    colorStops = arrayOf(
                        0f to palette.orb3.copy(alpha = 0.16f + activeAmp * 0.14f),
                        0.55f to layer.color.copy(alpha = 0.12f + activeAmp * 0.10f),
                        1f to palette.orb2.copy(alpha = 0.03f)
                    ),
                    center = Offset(cx - baseR * 0.16f, cy - baseR * 0.16f),
                    radius = baseR * layer.scale * 1.25f
                ),
                blendMode = BlendMode.Plus
            )

            drawPath(
                path = path,
                color = layer.color.copy(alpha = layer.alpha),
                style = Stroke(
                    width = (layer.strokePx + activeAmp * 1.2f).dp.toPx() * 0.55f,
                    cap = StrokeCap.Round,
                    join = StrokeJoin.Round
                ),
                blendMode = BlendMode.Plus
            )

            // Mesh dots along concentric sub-contours
            val ringRadii = floatArrayOf(0.98f, 0.86f, 0.72f)
            ringRadii.forEachIndexed { rIdx, rr ->
                val dotAlpha = ((0.50f - rIdx * 0.13f) * (if (muted) 0.5f else 0.85f + activeAmp * 0.35f)).coerceIn(0.08f, 0.95f)
                val dotColor = if (rIdx == 0) Color.White.copy(alpha = dotAlpha) else layer.color.copy(alpha = dotAlpha)
                val dotRadius = if (rIdx == 0) (1.1f + activeAmp * 0.65f) else 0.85f
                val stride = if (rIdx == 0) 1 else 2
                var i = 0
                while (i < layer.steps) {
                    val px = cx + (xs[i] - cx) * rr
                    val py = cy + (ys[i] - cy) * rr
                    drawCircle(
                        color = dotColor,
                        radius = dotRadius.dp.toPx() * 0.55f,
                        center = Offset(px, py),
                        blendMode = BlendMode.Plus
                    )
                    i += stride
                }
            }
        }

        // Luminous inner crest
        val corePath = Path()
        val corePts = 72
        for (i in 0 until corePts) {
            val theta = (i.toFloat() / corePts.toFloat()) * twoPi
            val ripple = 1f + (0.08f + activeAmp * 0.2f) * (sin(theta * 4f - phase * 1.6f) * 0.6f + cos(theta * 3f + phase * 1.1f) * 0.4f)
            val r = baseR * 0.62f * ripple
            val x = cx + cos(theta) * r
            val y = cy + sin(theta) * r
            if (i == 0) corePath.moveTo(x, y) else corePath.lineTo(x, y)
        }
        corePath.close()

        drawPath(
            path = corePath,
            brush = Brush.radialGradient(
                colorStops = arrayOf(
                    0f to Color.White.copy(alpha = if (muted) 0.40f else (0.68f + activeAmp * 0.25f).coerceIn(0f, 1f)),
                    0.38f to palette.orb3.copy(alpha = (0.45f + activeAmp * 0.25f).coerceIn(0f, 1f)),
                    0.78f to palette.orb1.copy(alpha = 0.22f),
                    1f to Color.Transparent
                ),
                center = Offset(cx, cy),
                radius = baseR * 0.68f
            ),
            blendMode = BlendMode.Plus
        )
        drawPath(
            path = corePath,
            color = Color.White.copy(alpha = if (muted) 0.35f else (0.72f + activeAmp * 0.22f).coerceIn(0f, 1f)),
            style = Stroke(width = (1.5f + activeAmp * 0.9f).dp.toPx() * 0.55f),
            blendMode = BlendMode.Plus
        )
    }
}
