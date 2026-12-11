@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.nawakai.fsw.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BookmarkAdd
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.data.AppIconCatalog
import com.nawakai.fsw.data.ArtifactSummary
import com.nawakai.fsw.data.CodeBlock
import com.nawakai.fsw.ui.theme.JetBrainsMonoFamily
import com.nawakai.fsw.ui.theme.LocalNawakColors
import kotlin.math.PI
import kotlin.math.sin

@Composable
fun NawakAppIcon(
    styleId: String,
    size: Dp = 32.dp,
    modifier: Modifier = Modifier
) {
    val item = AppIconCatalog.resolve(styleId)
    val shape = RoundedCornerShape(percent = 24)
    Image(
        painter = painterResource(id = item.resId),
        contentDescription = "NawakAi icon ${item.name}",
        contentScale = ContentScale.Crop,
        modifier = modifier
            .size(size)
            .clip(shape)
            .border(
                width = 1.dp,
                color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.7f),
                shape = shape
            )
    )
}

@Composable
fun NawakSurfaceCard(
    modifier: Modifier = Modifier,
    shape: RoundedCornerShape = RoundedCornerShape(20.dp),
    containerColor: Color = MaterialTheme.colorScheme.surfaceContainerLow,
    borderColor: Color = MaterialTheme.colorScheme.outlineVariant,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val ext = LocalNawakColors.current
    val resolvedBg = ext.cardSurface(containerColor, 0.88f)
    if (onClick != null) {
        Surface(
            onClick = onClick,
            modifier = modifier,
            shape = shape,
            color = resolvedBg,
            border = BorderStroke(1.dp, borderColor)
        ) {
            Column(content = content)
        }
    } else {
        Surface(
            modifier = modifier,
            shape = shape,
            color = resolvedBg,
            border = BorderStroke(1.dp, borderColor)
        ) {
            Column(content = content)
        }
    }
}

@Composable
fun NawakCodeBlockCard(
    codeBlock: CodeBlock,
    onCopy: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surfaceContainerHighest.copy(alpha = 0.72f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
    ) {
        Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(MaterialTheme.colorScheme.surfaceContainer)
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = codeBlock.language.uppercase(),
                    style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMonoFamily),
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .clickable { onCopy(codeBlock.code) }
                        .padding(horizontal = 8.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.ContentCopy,
                        contentDescription = null,
                        modifier = Modifier.size(14.dp),
                        tint = MaterialTheme.colorScheme.primary
                    )
                    Text(
                        text = "Salin kode",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(12.dp)
            ) {
                Text(
                    text = codeBlock.code,
                    style = MaterialTheme.typography.bodySmall.copy(
                        fontFamily = JetBrainsMonoFamily,
                        lineHeight = 18.sp
                    ),
                    color = MaterialTheme.colorScheme.onSurface
                )
            }
        }
    }
}

@Composable
fun NawakArtifactPreviewSheet(
    artifact: ArtifactSummary,
    onDismiss: () -> Unit,
    onCopy: (String) -> Unit,
    onSaveToLibrary: ((ArtifactSummary) -> Unit)? = null
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
        contentColor = MaterialTheme.colorScheme.onSurface
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f)
                ) {
                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(MaterialTheme.colorScheme.primaryContainer),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Description,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                    }
                    Column {
                        Text(
                            text = artifact.title,
                            style = MaterialTheme.typography.titleMedium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = "${artifact.kind.uppercase()} · Preview Lokal",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Outlined.Close, contentDescription = "Tutup")
                }
            }

            Text(
                text = artifact.summary,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Surface(
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.surfaceContainerHighest.copy(alpha = 0.6f),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 120.dp, max = 300.dp)
            ) {
                Text(
                    text = artifact.previewContent,
                    style = MaterialTheme.typography.bodySmall.copy(
                        fontFamily = JetBrainsMonoFamily,
                        lineHeight = 19.sp
                    ),
                    modifier = Modifier
                        .verticalScroll(rememberScrollState())
                        .padding(14.dp)
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedButton(
                    onClick = { onCopy(artifact.previewContent) },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Icon(Icons.Outlined.ContentCopy, null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Salin isi")
                }
                if (onSaveToLibrary != null) {
                    Button(
                        onClick = {
                            onSaveToLibrary(artifact)
                            onDismiss()
                        },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MaterialTheme.colorScheme.primary,
                            contentColor = MaterialTheme.colorScheme.onPrimary
                        )
                    ) {
                        Icon(Icons.Outlined.BookmarkAdd, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Simpan Library")
                    }
                }
            }
        }
    }
}

@Composable
fun NawakVoiceOrb(
    voiceState: String, // "IDLE" | "PERMISSION_EXPLAINER" | "LISTENING" | "TRANSCRIBING" | "ROUTING" | "WORKING" | "SPEAKING" | "PAUSED" | "ERROR" | "CANCELLED"
    size: Dp = 236.dp,
    audioLevel: Float = 0f,
    bands: Triple<Float, Float, Float> = Triple(0f, 0f, 0f),
    reducedMotion: Boolean = false,
    onPress: () -> Unit,
    modifier: Modifier = Modifier
) {
    val ext = LocalNawakColors.current
    val cs = MaterialTheme.colorScheme
    val isError = voiceState == "ERROR"
    val isPaused = voiceState == "PAUSED" || voiceState == "CANCELLED"
    val isActiveVoice = voiceState == "LISTENING" || voiceState == "TRANSCRIBING" || voiceState == "SPEAKING"
    val isThinking = voiceState == "ROUTING" || voiceState == "WORKING"

    val infinite = rememberInfiniteTransition(label = "orb_breath")
    val breath by infinite.animateFloat(
        initialValue = 0f,
        targetValue = (2 * PI).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = if (isThinking) 2200 else 4400, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "breath"
    )

    val idlePulse = if (reducedMotion || isPaused) 0f else (sin(breath) * 0.5f + 0.5f) * 0.14f
    val effAudio by animateFloatAsState(
        targetValue = if (reducedMotion) 0f else maxOf(audioLevel, if (voiceState == "IDLE") idlePulse else 0.08f),
        animationSpec = tween(90),
        label = "orb_audio"
    )
    val effLow = if (reducedMotion) 0f else bands.first
    val effMid = if (reducedMotion) 0f else bands.second
    val effHigh = if (reducedMotion) 0f else bands.third

    val orbBase = if (isError) cs.error else ext.voiceOrbBase
    val orbHighlight = if (isError) cs.errorContainer else ext.voiceOrbHighlight
    val orbRibbon = if (isError) cs.onErrorContainer else ext.voiceOrbRibbon

    Box(
        modifier = modifier
            .size(size)
            .clip(CircleShape)
            .clickable(onClick = onPress),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = this.size.width
            val h = this.size.height
            val cx = w / 2f
            val cy = h / 2f
            val radius = minOf(w, h) / 2f

            // Outer thin orbital ring matching VoiceOrb.tsx
            val outerScale = 0.94f + effAudio * 0.05f
            drawCircle(
                color = (if (isError) cs.error else if (isActiveVoice) orbHighlight else cs.outlineVariant)
                    .copy(alpha = if (isError || isActiveVoice) 0.55f else 0.42f),
                radius = radius * outerScale,
                style = Stroke(width = 1.5.dp.toPx())
            )

            // Secondary reactive pulse ring when active
            if (isActiveVoice && !reducedMotion) {
                drawCircle(
                    color = orbBase.copy(alpha = (0.25f + effAudio * 0.55f).coerceIn(0f, 0.85f)),
                    radius = radius * (0.86f + effAudio * 0.11f),
                    style = Stroke(width = 1.5.dp.toPx())
                )
            }

            // Luminous ambient halo
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(
                        (if (isError) cs.error else ext.voiceOrbGlow).copy(alpha = if (isPaused) 0.16f else (0.42f + effAudio * 0.30f)),
                        cs.primaryContainer.copy(alpha = if (isPaused) 0.06f else 0.24f),
                        Color.Transparent
                    ),
                    center = Offset(cx * 0.92f, cy * 0.88f),
                    radius = radius * (0.85f + effAudio * 0.12f)
                ),
                radius = radius * 0.92f
            )

            val orbScale = 0.78f * (1f + effAudio * 0.13f)
            val lobeUnit = radius * orbScale * 0.52f

            // Primary lobe
            val pCx = cx - lobeUnit * 0.42f
            val pCy = cy - lobeUnit * 0.48f
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(orbHighlight, orbBase, cs.primary.copy(alpha = 0.92f)),
                    center = Offset(pCx - lobeUnit * 0.2f, pCy - lobeUnit * 0.2f),
                    radius = lobeUnit * (1.1f + effLow * 0.14f)
                ),
                radius = lobeUnit * (1.0f + effLow * 0.13f),
                center = Offset(pCx, pCy),
                alpha = 0.95f
            )

            // Tertiary lobe
            val tCx = cx + lobeUnit * 0.38f
            val tCy = cy + lobeUnit * 0.44f
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(orbHighlight, cs.tertiary, orbBase.copy(alpha = 0.88f)),
                    center = Offset(tCx, tCy + lobeUnit * 0.1f),
                    radius = lobeUnit * (1.1f + effHigh * 0.14f)
                ),
                radius = lobeUnit * (1.0f + effHigh * 0.14f),
                center = Offset(tCx, tCy),
                alpha = 0.92f
            )

            // Secondary lobe
            val sCx = cx + lobeUnit * 0.50f
            val sCy = cy - lobeUnit * 0.36f
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(orbRibbon, cs.secondary, cs.primaryContainer.copy(alpha = 0.9f)),
                    center = Offset(sCx + lobeUnit * 0.1f, sCy - lobeUnit * 0.1f),
                    radius = lobeUnit * (1.05f + effMid * 0.15f)
                ),
                radius = lobeUnit * (0.96f + effMid * 0.15f),
                center = Offset(sCx, sCy),
                alpha = 0.90f
            )

            // Sweeping organic center ribbon (exact Bezier proportions from 240x240 SVG viewBox)
            val rotDeg = (effMid - effLow) * 16f + effAudio * 10f + if (isThinking) (breath * 28f) else 0f
            val sv = (radius * 2f * 0.78f) / 240f
            val ox = cx - 120f * sv
            val oy = cy - 120f * sv
            val ribbonPath = Path().apply {
                moveTo(ox + 48f * sv, oy + 128f * sv)
                cubicTo(ox + 48f * sv, oy + 92f * sv, ox + 92f * sv, oy + 94f * sv, ox + 122f * sv, oy + 114f * sv)
                cubicTo(ox + 150f * sv, oy + 132f * sv, ox + 192f * sv, oy + 128f * sv, ox + 190f * sv, oy + 92f * sv)
                cubicTo(ox + 198f * sv, oy + 134f * sv, ox + 158f * sv, oy + 164f * sv, ox + 118f * sv, oy + 148f * sv)
                cubicTo(ox + 86f * sv, oy + 135f * sv, ox + 58f * sv, oy + 158f * sv, ox + 48f * sv, oy + 128f * sv)
                close()
            }
            rotate(degrees = rotDeg, pivot = Offset(cx, cy)) {
                scale(1f + effAudio * 0.06f, 1f + effAudio * 0.06f, pivot = Offset(cx, cy)) {
                    drawPath(
                        path = ribbonPath,
                        brush = Brush.linearGradient(
                            colors = listOf(orbBase, orbHighlight, orbRibbon),
                            start = Offset(ox + 48f * sv, oy + 120f * sv),
                            end = Offset(ox + 190f * sv, oy + 100f * sv)
                        ),
                        alpha = 0.93f
                    )
                }
            }

            // Specular highlight ellipse
            rotate(degrees = -22f, pivot = Offset(ox + 92f * sv, oy + 70f * sv)) {
                drawOval(
                    color = Color.White.copy(alpha = (0.22f + effAudio * 0.14f).coerceIn(0f, 0.45f)),
                    topLeft = Offset(ox + 70f * sv, oy + 59f * sv),
                    size = Size(44f * sv, 22f * sv)
                )
            }
        }
    }
}
