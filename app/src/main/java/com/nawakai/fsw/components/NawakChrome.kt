package com.nawakai.fsw.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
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
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowDownward
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.state.AgentPersona
import com.nawakai.fsw.state.DockDestination
import com.nawakai.fsw.state.DockLabelMode
import com.nawakai.fsw.state.DockStyleMode
import com.nawakai.fsw.state.NawakCoreMode
import com.nawakai.fsw.state.NawakDestination
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.state.NawakSurfaceStyle
import com.nawakai.fsw.theme.LocalNawakColors
import com.nawakai.fsw.theme.NawakLauncherPalette
import com.nawakai.fsw.theme.NawakMotionScheme
import kotlinx.coroutines.delay

fun dockIconFor(dest: DockDestination): ImageVector = when (dest) {
    DockDestination.HOME -> Icons.Outlined.Home
    DockDestination.OBROLAN -> Icons.Outlined.ChatBubbleOutline
    DockDestination.STUDIO -> Icons.Outlined.AutoAwesome
    DockDestination.WORKSPACE -> Icons.Outlined.FolderOpen
    DockDestination.SKILLS -> Icons.Outlined.Explore
    DockDestination.SETTINGS -> Icons.Outlined.Settings
}

enum class NawakGroupedPosition {
    FIRST,
    MIDDLE,
    LAST,
    SINGLE
}

@Composable
fun groupedExpressiveShape(position: NawakGroupedPosition): RoundedCornerShape {
    val d = LocalNawakColors.current.density
    val outer = d.groupedOuterCorner
    val inner = d.groupedInnerCorner
    return when (position) {
        NawakGroupedPosition.FIRST -> RoundedCornerShape(
            topStart = outer,
            topEnd = outer,
            bottomStart = inner,
            bottomEnd = inner
        )
        NawakGroupedPosition.MIDDLE -> RoundedCornerShape(inner)
        NawakGroupedPosition.LAST -> RoundedCornerShape(
            topStart = inner,
            topEnd = inner,
            bottomStart = outer,
            bottomEnd = outer
        )
        NawakGroupedPosition.SINGLE -> RoundedCornerShape(outer)
    }
}

@Composable
fun NawakSettingsGroup(
    title: String,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    val d = LocalNawakColors.current.density
    Column(
        verticalArrangement = Arrangement.spacedBy(4.dp),
        modifier = modifier.fillMaxWidth()
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.primary,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
        )
        Column(
            verticalArrangement = Arrangement.spacedBy(3.dp),
            modifier = Modifier.fillMaxWidth(),
            content = content
        )
        Spacer(Modifier.height(d.sectionSpacing / 2))
    }
}

@Composable
fun NawakGroupedItem(
    title: String,
    position: NawakGroupedPosition,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    onClick: (() -> Unit)? = null,
    content: (@Composable ColumnScope.() -> Unit)? = null
) {
    val ext = LocalNawakColors.current
    val d = ext.density
    val containerColor = MaterialTheme.colorScheme.surfaceContainerLow.copy(
        alpha = if (ext.surfaceStyle == NawakSurfaceStyle.KACA) 0.92f else 1f
    )
    Surface(
        shape = groupedExpressiveShape(position),
        color = containerColor,
        border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.65f)),
        modifier = modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.padding(
                horizontal = d.cardPadding,
                vertical = d.listItemVerticalPadding
            )
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                if (leading != null) {
                    Box(contentAlignment = Alignment.Center) {
                        leading()
                    }
                }
                Column(
                    verticalArrangement = Arrangement.spacedBy(2.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    if (!subtitle.isNullOrBlank()) {
                        Text(
                            text = subtitle,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                if (trailing != null) {
                    Box(contentAlignment = Alignment.CenterEnd) {
                        trailing()
                    }
                }
            }
            if (content != null) {
                content()
            }
        }
    }
}

@Composable
fun NawakExpressiveTopBar(
    activeMode: NawakCoreMode,
    palette: NawakLauncherPalette,
    expression: NawakExpression,
    onOpenDrawer: () -> Unit,
    onSwitchCoreMode: (NawakCoreMode) -> Unit,
    onNewAction: () -> Unit,
    newActionDescription: String = "Percakapan baru",
    agentPersona: AgentPersona? = null,
    onChangeAgentPersona: ((AgentPersona) -> Unit)? = null,
    trailingExtra: (@Composable () -> Unit)? = null
) {
    val ext = LocalNawakColors.current
    var modeMenuOpen by remember { mutableStateOf(false) }

    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        NawakTopCircleButton(
            icon = Icons.Outlined.Menu,
            contentDescription = "Buka menu",
            onClick = onOpenDrawer,
            containerColor = MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = ext.glassAlpha)
        )

        Box {
            Surface(
                onClick = { modeMenuOpen = true },
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = ext.glassAlpha),
                border = BorderStroke(1.dp, ext.cardBorder)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(horizontal = 13.dp, vertical = 7.dp)
                ) {
                    NawakMascotAvatar(
                        size = 22.dp,
                        palette = palette,
                        expression = agentPersona?.expression ?: expression
                    )
                    Text(
                        text = activeMode.label,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (agentPersona != null && activeMode == NawakCoreMode.NGOBROL) {
                        Text(
                            text = "· ${agentPersona.shortLabel}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1
                        )
                    }
                    Icon(
                        imageVector = Icons.Outlined.KeyboardArrowDown,
                        contentDescription = "Pilih mode",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(17.dp)
                    )
                }
            }

            DropdownMenu(
                expanded = modeMenuOpen,
                onDismissRequest = { modeMenuOpen = false }
            ) {
                NawakCoreMode.entries.forEach { mode ->
                    val selected = mode == activeMode
                    val icon = when (mode) {
                        NawakCoreMode.NGOBROL -> Icons.Outlined.ChatBubbleOutline
                        NawakCoreMode.STUDIO -> Icons.Outlined.AutoAwesome
                        NawakCoreMode.LIVE -> Icons.Outlined.GraphicEq
                    }
                    DropdownMenuItem(
                        text = {
                            Column {
                                Text(
                                    text = mode.label,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.SemiBold,
                                    color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
                                )
                                Text(
                                    text = mode.subtitle,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        leadingIcon = {
                            Icon(
                                imageVector = icon,
                                contentDescription = null,
                                tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        },
                        trailingIcon = if (selected) {
                            {
                                Icon(
                                    imageVector = Icons.Outlined.Check,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        } else null,
                        onClick = {
                            modeMenuOpen = false
                            onSwitchCoreMode(mode)
                        }
                    )
                }

                if (agentPersona != null && onChangeAgentPersona != null) {
                    HorizontalDivider(color = ext.cardBorder)
                    AgentPersona.entries.forEach { persona ->
                        val isCur = persona == agentPersona
                        DropdownMenuItem(
                            text = {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(
                                        text = persona.shortLabel,
                                        fontWeight = if (isCur) FontWeight.Bold else FontWeight.Normal
                                    )
                                    Text(
                                        text = "· ${persona.role}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            },
                            leadingIcon = {
                                NawakMascotAvatar(
                                    size = 20.dp,
                                    palette = palette,
                                    expression = persona.expression
                                )
                            },
                            onClick = {
                                onChangeAgentPersona(persona)
                                modeMenuOpen = false
                            }
                        )
                    }
                }
            }
        }

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            if (trailingExtra != null) {
                trailingExtra()
            }
            NawakTopCircleButton(
                icon = Icons.Outlined.Add,
                contentDescription = newActionDescription,
                onClick = onNewAction,
                containerColor = MaterialTheme.colorScheme.primaryContainer,
                contentColor = MaterialTheme.colorScheme.onPrimaryContainer
            )
        }
    }
}

@Composable
fun NawakTopCircleButton(
    icon: ImageVector,
    contentDescription: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    containerColor: Color = MaterialTheme.colorScheme.surfaceContainerHigh,
    contentColor: Color = MaterialTheme.colorScheme.onSurface
) {
    Surface(
        onClick = onClick,
        shape = CircleShape,
        color = containerColor,
        contentColor = contentColor,
        border = BorderStroke(1.dp, LocalNawakColors.current.cardBorder.copy(alpha = 0.7f)),
        modifier = modifier.size(42.dp)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(icon, contentDescription = contentDescription, modifier = Modifier.size(20.dp))
        }
    }
}

@Composable
fun UserInitialsBadge(
    nickname: String,
    onClick: () -> Unit,
    size: Dp = 40.dp
) {
    val initials = nickname.trim()
        .split(" ")
        .filter { it.isNotBlank() }
        .take(2)
        .map { it.first().uppercaseChar() }
        .joinToString("")
        .ifEmpty { "N" }

    Surface(
        onClick = onClick,
        shape = CircleShape,
        color = MaterialTheme.colorScheme.primaryContainer,
        contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
        border = BorderStroke(1.5.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.35f)),
        modifier = Modifier.size(size)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(
                text = initials,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
fun CodeBlockCard(
    lang: String,
    title: String,
    code: String,
    onCopy: () -> Unit
) {
    val ext = LocalNawakColors.current
    var copied by remember { mutableStateOf(false) }

    LaunchedEffect(copied) {
        if (copied) {
            delay(1800)
            copied = false
        }
    }

    Surface(
        shape = RoundedCornerShape(20.dp),
        color = if (ext.isDark) Color(0xFF0B0D14) else Color(0xFF131622),
        border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.7f)),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color.White.copy(alpha = 0.06f))
                    .padding(horizontal = 14.dp, vertical = 9.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = MaterialTheme.colorScheme.primary.copy(alpha = 0.22f)
                    ) {
                        Text(
                            text = lang.ifBlank { "code" }.uppercase(),
                            style = MaterialTheme.typography.labelSmall,
                            color = Color(0xFFF8FAFC),
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                        )
                    }
                    if (title.isNotBlank() && !title.equals("Snippet", true)) {
                        Text(
                            text = title,
                            style = MaterialTheme.typography.labelSmall,
                            color = Color(0xFFCBD5E1),
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
                Surface(
                    onClick = {
                        copied = true
                        onCopy()
                    },
                    shape = CircleShape,
                    color = if (copied) Color(0xFF10B981).copy(alpha = 0.25f) else Color.White.copy(alpha = 0.12f)
                ) {
                    AnimatedContent(
                        targetState = copied,
                        transitionSpec = { fadeIn() togetherWith fadeOut() },
                        label = "copy_code"
                    ) { isCopied ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        ) {
                            Icon(
                                imageVector = if (isCopied) Icons.Outlined.Check else Icons.Outlined.ContentCopy,
                                contentDescription = "Salin kode",
                                tint = Color.White,
                                modifier = Modifier.size(13.dp)
                            )
                            Text(
                                text = if (isCopied) "Tersalin" else "Salin",
                                fontSize = 11.sp,
                                color = Color.White,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }
            }
            Text(
                text = code,
                style = MaterialTheme.typography.bodySmall.copy(
                    fontFamily = FontFamily.Monospace,
                    lineHeight = 19.sp
                ),
                color = Color(0xFFF1F5F9),
                modifier = Modifier
                    .horizontalScroll(rememberScrollState())
                    .padding(14.dp)
            )
        }
    }
}

private sealed interface NawakRichBlock {
    data class Paragraph(val text: String) : NawakRichBlock
    data class Heading(val level: Int, val text: String) : NawakRichBlock
    data class Code(val lang: String, val code: String) : NawakRichBlock
    data class Quote(val lines: List<String>) : NawakRichBlock
    data class MathBlock(val expr: String) : NawakRichBlock
    data class BulletList(val items: List<Pair<Int, String>>) : NawakRichBlock
    data class Table(val headers: List<String>, val rows: List<List<String>>) : NawakRichBlock
}

internal fun normalizeLatexSymbols(raw: String): String {
    var out = raw
    val replacements = listOf(
        "\\alpha" to "α",
        "\\beta" to "β",
        "\\gamma" to "γ",
        "\\delta" to "δ",
        "\\Delta" to "Δ",
        "\\theta" to "θ",
        "\\lambda" to "λ",
        "\\mu" to "μ",
        "\\pi" to "π",
        "\\sigma" to "σ",
        "\\Sigma" to "∑",
        "\\sum" to "∑",
        "\\prod" to "∏",
        "\\int" to "∫",
        "\\infty" to "∞",
        "\\approx" to "≈",
        "\\neq" to "≠",
        "\\leq" to "≤",
        "\\le" to "≤",
        "\\geq" to "≥",
        "\\ge" to "≥",
        "\\times" to "×",
        "\\cdot" to "·",
        "\\pm" to "±",
        "\\div" to "÷",
        "\\rightarrow" to "→",
        "\\to" to "→",
        "\\leftarrow" to "←",
        "\\Rightarrow" to "⇒",
        "\\sqrt" to "√",
        "^2" to "²",
        "^3" to "³",
        "^n" to "ⁿ"
    )
    out = Regex("\\\\frac\\{([^}]*)\\}\\{([^}]*)\\}").replace(out) { m ->
        "(${m.groupValues[1]})/(${m.groupValues[2]})"
    }
    replacements.forEach { (k, v) -> out = out.replace(k, v) }
    return out.replace("\\(", "").replace("\\)", "").replace("\\[", "").replace("\\]", "")
}

private fun parseRichBlocks(markdown: String): List<NawakRichBlock> {
    val lines = markdown.replace("\r\n", "\n").split("\n")
    val blocks = mutableListOf<NawakRichBlock>()
    var i = 0
    while (i < lines.size) {
        val line = lines[i]
        val trimmed = line.trim()

        if (trimmed.isEmpty()) {
            i++
            continue
        }

        // Fenced code block
        if (trimmed.startsWith("```")) {
            val lang = trimmed.removePrefix("```").trim()
            val sb = StringBuilder()
            i++
            while (i < lines.size && !lines[i].trim().startsWith("```")) {
                if (sb.isNotEmpty()) sb.append('\n')
                sb.append(lines[i])
                i++
            }
            if (i < lines.size) i++
            blocks.add(NawakRichBlock.Code(lang = lang.ifBlank { "code" }, code = sb.toString()))
            continue
        }

        // Display LaTeX math block $$ ... $$
        if (trimmed.startsWith("$$")) {
            val singleLine = trimmed.removePrefix("$$")
            if (singleLine.endsWith("$$") && singleLine.length > 2) {
                blocks.add(NawakRichBlock.MathBlock(normalizeLatexSymbols(singleLine.removeSuffix("$$").trim())))
                i++
                continue
            } else {
                val sb = StringBuilder(singleLine)
                i++
                while (i < lines.size && !lines[i].trim().endsWith("$$")) {
                    if (sb.isNotEmpty()) sb.append('\n')
                    sb.append(lines[i])
                    i++
                }
                if (i < lines.size) {
                    val tail = lines[i].trim().removeSuffix("$$")
                    if (tail.isNotBlank()) sb.append('\n').append(tail)
                    i++
                }
                blocks.add(NawakRichBlock.MathBlock(normalizeLatexSymbols(sb.toString().trim())))
                continue
            }
        }

        // Markdown Table
        if (trimmed.startsWith("|") && i + 1 < lines.size && lines[i + 1].trim().matches(Regex("^\\|?[\\s:\\-|]+\\|?$")) && lines[i + 1].contains("-")) {
            fun splitRow(raw: String): List<String> =
                raw.trim().removePrefix("|").removeSuffix("|").split("|").map { it.trim() }
            val headers = splitRow(trimmed)
            i += 2
            val rows = mutableListOf<List<String>>()
            while (i < lines.size && lines[i].trim().startsWith("|")) {
                rows.add(splitRow(lines[i]))
                i++
            }
            blocks.add(NawakRichBlock.Table(headers = headers, rows = rows))
            continue
        }

        // Heading
        val headingMatch = Regex("^(#{1,3})\\s+(.+)$").find(trimmed)
        if (headingMatch != null) {
            blocks.add(NawakRichBlock.Heading(headingMatch.groupValues[1].length, headingMatch.groupValues[2]))
            i++
            continue
        }

        // Blockquote
        if (trimmed.startsWith(">")) {
            val qLines = mutableListOf<String>()
            while (i < lines.size && lines[i].trim().startsWith(">")) {
                qLines.add(lines[i].trim().removePrefix(">").trim())
                i++
            }
            blocks.add(NawakRichBlock.Quote(qLines))
            continue
        }

        // Bullet or numbered list
        val listPattern = Regex("^(\\s*)(?:[-*•]|\\d+\\.)\\s+(.+)$")
        if (listPattern.matches(line)) {
            val items = mutableListOf<Pair<Int, String>>()
            while (i < lines.size) {
                val m = listPattern.find(lines[i]) ?: break
                val indentLevel = (m.groupValues[1].length / 2).coerceIn(0, 3)
                items.add(indentLevel to m.groupValues[2])
                i++
            }
            blocks.add(NawakRichBlock.BulletList(items))
            continue
        }

        // Paragraph
        val para = mutableListOf<String>()
        while (i < lines.size) {
            val cur = lines[i]
            val cTrim = cur.trim()
            if (cTrim.isEmpty() || cTrim.startsWith("```") || cTrim.startsWith("$$") || cTrim.startsWith(">") ||
                Regex("^(#{1,3})\\s+").containsMatchIn(cTrim) || listPattern.matches(cur) ||
                (cTrim.startsWith("|") && i + 1 < lines.size && lines[i + 1].contains("---"))
            ) {
                break
            }
            para.add(cur)
            i++
        }
        blocks.add(NawakRichBlock.Paragraph(para.joinToString("\n")))
    }
    return blocks
}

@Composable
private fun buildInlineRichAnnotated(text: String, codeBg: Color, primaryColor: Color): AnnotatedString {
    val normalized = Regex("\\$([^$]+)\\$").replace(text) { m ->
        normalizeLatexSymbols(m.groupValues[1])
    }
    return buildAnnotatedString {
        var idx = 0
        while (idx < normalized.length) {
            when {
                normalized.startsWith("**", idx) -> {
                    val end = normalized.indexOf("**", idx + 2)
                    if (end > idx + 2) {
                        withStyle(SpanStyle(fontWeight = FontWeight.Bold)) {
                            append(normalized.substring(idx + 2, end))
                        }
                        idx = end + 2
                    } else {
                        append("**")
                        idx += 2
                    }
                }
                normalized.startsWith("`", idx) -> {
                    val end = normalized.indexOf('`', idx + 1)
                    if (end > idx + 1) {
                        withStyle(
                            SpanStyle(
                                fontFamily = FontFamily.Monospace,
                                background = codeBg,
                                color = primaryColor,
                                fontWeight = FontWeight.Medium
                            )
                        ) {
                            append(" ${normalized.substring(idx + 1, end)} ")
                        }
                        idx = end + 1
                    } else {
                        append('`')
                        idx += 1
                    }
                }
                normalized.startsWith("*", idx) && !normalized.startsWith("* ", idx) -> {
                    val end = normalized.indexOf('*', idx + 1)
                    if (end > idx + 1) {
                        withStyle(SpanStyle(fontStyle = FontStyle.Italic)) {
                            append(normalized.substring(idx + 1, end))
                        }
                        idx = end + 1
                    } else {
                        append('*')
                        idx += 1
                    }
                }
                else -> {
                    append(normalized[idx])
                    idx += 1
                }
            }
        }
    }
}

@Composable
fun NawakRichMarkdownText(
    markdown: String,
    onCopyCode: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val ext = LocalNawakColors.current
    val blocks = remember(markdown) { parseRichBlocks(markdown) }
    val codeBg = MaterialTheme.colorScheme.surfaceContainerHigh
    val primary = MaterialTheme.colorScheme.primary

    Column(
        verticalArrangement = Arrangement.spacedBy(10.dp),
        modifier = modifier.fillMaxWidth()
    ) {
        blocks.forEach { block ->
            when (block) {
                is NawakRichBlock.Heading -> {
                    val style = when (block.level) {
                        1 -> MaterialTheme.typography.titleLarge
                        2 -> MaterialTheme.typography.titleMedium
                        else -> MaterialTheme.typography.titleSmall
                    }
                    Text(
                        text = buildInlineRichAnnotated(block.text, codeBg, primary),
                        style = style,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                is NawakRichBlock.Paragraph -> {
                    Text(
                        text = buildInlineRichAnnotated(block.text, codeBg, primary),
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                is NawakRichBlock.Code -> {
                    CodeBlockCard(
                        lang = block.lang,
                        title = "Snippet",
                        code = block.code,
                        onCopy = { onCopyCode(block.code) }
                    )
                }
                is NawakRichBlock.MathBlock -> {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = block.expr,
                            style = MaterialTheme.typography.bodyMedium.copy(
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Medium
                            ),
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier
                                .horizontalScroll(rememberScrollState())
                                .padding(horizontal = 14.dp, vertical = 10.dp)
                        )
                    }
                }
                is NawakRichBlock.Quote -> {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.25f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = buildInlineRichAnnotated(block.lines.joinToString("\n"), codeBg, primary),
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                        )
                    }
                }
                is NawakRichBlock.BulletList -> {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        block.items.forEach { (indent, itemText) ->
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.padding(start = (indent * 14).dp)
                            ) {
                                Text(
                                    text = "•",
                                    style = MaterialTheme.typography.bodyLarge,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.primary
                                )
                                Text(
                                    text = buildInlineRichAnnotated(itemText, codeBg, primary),
                                    style = MaterialTheme.typography.bodyLarge,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
                is NawakRichBlock.Table -> {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.horizontalScroll(rememberScrollState())
                        ) {
                            Row(
                                modifier = Modifier
                                    .background(MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f))
                                    .padding(vertical = 8.dp, horizontal = 10.dp)
                            ) {
                                block.headers.forEach { head ->
                                    Text(
                                        text = head,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.onSurface,
                                        modifier = Modifier.width(126.dp).padding(horizontal = 6.dp)
                                    )
                                }
                            }
                            HorizontalDivider(color = ext.cardBorder)
                            block.rows.forEachIndexed { rIdx, row ->
                                Row(
                                    modifier = Modifier.padding(vertical = 8.dp, horizontal = 10.dp)
                                ) {
                                    block.headers.indices.forEach { cIdx ->
                                        val cell = row.getOrNull(cIdx).orEmpty()
                                        Text(
                                            text = buildInlineRichAnnotated(cell, codeBg, primary),
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurface,
                                            modifier = Modifier.width(126.dp).padding(horizontal = 6.dp)
                                        )
                                    }
                                }
                                if (rIdx < block.rows.lastIndex) {
                                    HorizontalDivider(color = ext.cardBorder.copy(alpha = 0.55f))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun NawakSwitchRow(
    title: String,
    subtitle: String? = null,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp)
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.onSurface
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange
        )
    }
}

@Composable
fun BottomDockBar(
    items: List<DockDestination>,
    activeDestination: NawakDestination,
    dockStyle: DockStyleMode,
    labelMode: DockLabelMode,
    onSelect: (DockDestination) -> Unit,
    onOpenCustomizer: () -> Unit,
    modifier: Modifier = Modifier
) {
    val ext = LocalNawakColors.current
    val containerColor = when (dockStyle) {
        DockStyleMode.GLASS -> MaterialTheme.colorScheme.surface.copy(alpha = if (ext.isDark) 0.88f else 0.94f)
        DockStyleMode.SOLID -> MaterialTheme.colorScheme.surfaceContainerHigh
    }
    Surface(
        shape = CircleShape,
        color = containerColor,
        tonalElevation = 6.dp,
        shadowElevation = 10.dp,
        border = BorderStroke(1.dp, ext.cardBorder),
        modifier = modifier
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp)
        ) {
            items.forEach { dest ->
                val isSelected = dest.destination == activeDestination ||
                    (dest == DockDestination.WORKSPACE && activeDestination == NawakDestination.EXPLORE_SKILLS)
                val bg by animateColorAsState(
                    targetValue = if (isSelected) MaterialTheme.colorScheme.primary else Color.Transparent,
                    animationSpec = NawakMotionScheme.snappySpring(),
                    label = "dock_bg"
                )
                val fg by animateColorAsState(
                    targetValue = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                    animationSpec = NawakMotionScheme.snappySpring(),
                    label = "dock_fg"
                )
                Surface(
                    onClick = { onSelect(dest) },
                    shape = CircleShape,
                    color = bg,
                    contentColor = fg
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                        modifier = Modifier.padding(
                            horizontal = if (labelMode == DockLabelMode.ICON_ONLY) 12.dp else 11.dp,
                            vertical = 8.dp
                        )
                    ) {
                        Icon(
                            imageVector = dockIconFor(dest),
                            contentDescription = dest.label,
                            modifier = Modifier.size(18.dp)
                        )
                        if (labelMode == DockLabelMode.ICON_LABEL) {
                            Text(
                                text = dest.label,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
            Box(
                modifier = Modifier
                    .padding(horizontal = 2.dp)
                    .size(width = 1.dp, height = 22.dp)
                    .background(ext.cardBorder)
            )
            IconButton(
                onClick = onOpenCustomizer,
                modifier = Modifier.size(36.dp)
            ) {
                Icon(
                    imageVector = Icons.Outlined.Tune,
                    contentDescription = "Kustomisasi Dock",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(17.dp)
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DockCustomizerSheet(
    items: List<DockDestination>,
    dockStyle: DockStyleMode,
    labelMode: DockLabelMode,
    onChangeItems: (List<DockDestination>) -> Unit,
    onChangeDockStyle: (DockStyleMode) -> Unit,
    onChangeLabelMode: (DockLabelMode) -> Unit,
    onDismiss: () -> Unit
) {
    val ext = LocalNawakColors.current
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column {
                    Text(
                        text = "Kustomisasi Dock Bawah",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Pilih 2 sampai 5 menu utama & atur urutannya",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Outlined.Close, contentDescription = "Tutup")
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                DockStyleMode.entries.forEach { mode ->
                    val selected = mode == dockStyle
                    Surface(
                        onClick = { onChangeDockStyle(mode) },
                        shape = CircleShape,
                        color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                        contentColor = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.weight(1f)
                    ) {
                        Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 10.dp)) {
                            Text(mode.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                DockLabelMode.entries.forEach { mode ->
                    val selected = mode == labelMode
                    Surface(
                        onClick = { onChangeLabelMode(mode) },
                        shape = CircleShape,
                        color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                        contentColor = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.weight(1f)
                    ) {
                        Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 10.dp)) {
                            Text(mode.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            HorizontalDivider(color = ext.cardBorder)

            Text(
                text = "Urutan Aktif (${items.size}/5)",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary
            )

            items.forEachIndexed { idx, dest ->
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    border = BorderStroke(1.dp, ext.cardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Icon(dockIconFor(dest), contentDescription = null, modifier = Modifier.size(18.dp))
                            Text(dest.label, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            IconButton(
                                enabled = idx > 0,
                                onClick = {
                                    val mutable = items.toMutableList()
                                    val tmp = mutable[idx - 1]
                                    mutable[idx - 1] = mutable[idx]
                                    mutable[idx] = tmp
                                    onChangeItems(mutable)
                                },
                                modifier = Modifier.size(32.dp)
                            ) {
                                Icon(Icons.Outlined.ArrowUpward, contentDescription = "Naik", modifier = Modifier.size(16.dp))
                            }
                            IconButton(
                                enabled = idx < items.lastIndex,
                                onClick = {
                                    val mutable = items.toMutableList()
                                    val tmp = mutable[idx + 1]
                                    mutable[idx + 1] = mutable[idx]
                                    mutable[idx] = tmp
                                    onChangeItems(mutable)
                                },
                                modifier = Modifier.size(32.dp)
                            ) {
                                Icon(Icons.Outlined.ArrowDownward, contentDescription = "Turun", modifier = Modifier.size(16.dp))
                            }
                            if (items.size > 2) {
                                IconButton(
                                    onClick = { onChangeItems(items.filterNot { it == dest }) },
                                    modifier = Modifier.size(32.dp)
                                ) {
                                    Icon(Icons.Outlined.Close, contentDescription = "Hapus", modifier = Modifier.size(16.dp))
                                }
                            }
                        }
                    }
                }
            }

            val available = DockDestination.entries.filterNot { items.contains(it) }
            if (available.isNotEmpty() && items.size < 5) {
                Text(
                    text = "Tambahkan ke Dock",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.horizontalScroll(rememberScrollState())
                ) {
                    available.forEach { dest ->
                        Surface(
                            onClick = { onChangeItems(items + dest) },
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.primaryContainer,
                            contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                            ) {
                                Icon(dockIconFor(dest), contentDescription = null, modifier = Modifier.size(15.dp))
                                Text("+ ${dest.label}", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }
            }

            Button(
                onClick = onDismiss,
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary
                ),
                modifier = Modifier.fillMaxWidth().padding(top = 4.dp)
            ) {
                Icon(Icons.Outlined.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Selesai", fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(8.dp))
        }
    }
}
