@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.nawakai.fsw.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Code
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.MicOff
import androidx.compose.material.icons.outlined.MoreHoriz
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.Stop
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.nawakai.fsw.data.ArtifactSummary
import com.nawakai.fsw.data.AttachmentItem
import com.nawakai.fsw.data.Conversation
import com.nawakai.fsw.data.LibraryItem
import com.nawakai.fsw.data.NawakDemoSeed
import com.nawakai.fsw.data.NawakRecommendationEngine
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.data.StudioProject
import com.nawakai.fsw.data.ThinkingStep
import com.nawakai.fsw.peripherals.NawakFileHelper
import com.nawakai.fsw.peripherals.NawakSpeechController
import com.nawakai.fsw.ui.components.NawakAppIcon
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.theme.JetBrainsMonoFamily
import com.nawakai.fsw.ui.theme.LocalNawakColors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.abs

private data class ToolModeMeta(
    val id: String,
    val label: String,
    val subtitle: String,
    val icon: ImageVector
)

private val TOOL_MODES = listOf(
    ToolModeMeta("image", "Buat gambar", "Visualisasikan dan edit", Icons.Outlined.Image),
    ToolModeMeta("canvas", "Canvas", "Buat kode, tulis, atau buka NawakStudio", Icons.Outlined.Layers),
    ToolModeMeta("research", "Deep Research", "Dapatkan laporan mendetail", Icons.Outlined.Explore),
    ToolModeMeta("learning", "Pembelajaran terpandu", "Dapatkan bantuan langkah demi langkah", Icons.AutoMirrored.Outlined.MenuBook)
)

private fun toolMetaFor(id: String?): ToolModeMeta? = TOOL_MODES.firstOrNull { it.id == id }

@Composable
private fun rememberUriThumbnail(uriString: String?, maxSizePx: Int = 320): ImageBitmap? {
    val ctx = LocalContext.current
    val bmpState by produceState<ImageBitmap?>(initialValue = null, uriString) {
        value = if (uriString.isNullOrBlank()) null
        else withContext(Dispatchers.IO) {
            NawakFileHelper.loadThumbnailBitmap(ctx, uriString, maxSizePx)
        }
    }
    return bmpState
}

@Composable
private fun FormattedMarkdownText(
    text: String,
    color: Color,
    modifier: Modifier = Modifier
) {
    val cs = MaterialTheme.colorScheme
    val annotated = remember(text, color, cs.primary, cs.surfaceContainer) {
        buildAnnotatedString {
            val regex = Regex("(\\*\\*[^*]+\\*\\*|`[^`]+`)")
            var cursor = 0
            for (match in regex.findAll(text)) {
                if (match.range.first > cursor) {
                    append(text.substring(cursor, match.range.first))
                }
                val token = match.value
                when {
                    token.startsWith("**") && token.endsWith("**") && token.length > 4 -> {
                        withStyle(SpanStyle(fontWeight = FontWeight.SemiBold, color = color)) {
                            append(token.substring(2, token.length - 2))
                        }
                    }
                    token.startsWith("`") && token.endsWith("`") && token.length > 2 -> {
                        withStyle(
                            SpanStyle(
                                fontFamily = JetBrainsMonoFamily,
                                background = cs.surfaceContainer,
                                color = cs.primary,
                                fontSize = 13.sp
                            )
                        ) {
                            append(" ${token.substring(1, token.length - 1)} ")
                        }
                    }
                    else -> append(token)
                }
                cursor = match.range.last + 1
            }
            if (cursor < text.length) {
                append(text.substring(cursor))
            }
        }
    }
    Text(
        text = annotated,
        color = color,
        style = MaterialTheme.typography.bodyMedium.copy(fontSize = 15.sp, lineHeight = 23.sp),
        modifier = modifier
    )
}

@Composable
fun ChatScreen(
    prefs: NawakUserPrefs,
    activeConversation: Conversation?,
    allConversations: List<Conversation>,
    projects: List<StudioProject>,
    library: List<LibraryItem>,
    draftText: String,
    onDraftChange: (String) -> Unit,
    activeToolMode: String?,
    onSelectToolMode: (String?) -> Unit,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    isGenerating: Boolean,
    liveThinkingSteps: List<ThinkingStep>,
    activeThinkingStepIndex: Int,
    speakingMessageId: String?,
    speechController: NawakSpeechController,
    onBack: () -> Unit,
    onNewChat: () -> Unit,
    onOpenVoice: () -> Unit,
    onOpenSkills: () -> Unit,
    onTogglePin: (String) -> Unit,
    onSendMessage: (text: String, attachments: List<AttachmentItem>, simulateError: Boolean, candidateId: String?) -> Unit,
    onStopGenerating: () -> Unit,
    onRetryLast: (String) -> Unit,
    onRegenerate: (String, String) -> Unit,
    onFeedback: (String, String, String?) -> Unit,
    onEscalateToStudio: (String) -> Unit,
    onPreviewArtifact: (ArtifactSummary) -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    val ctx = LocalContext.current
    val clipboard = LocalClipboardManager.current

    val pendingAttachments = remember { mutableStateListOf<AttachmentItem>() }
    var simulateErrorNext by remember { mutableStateOf(false) }
    var headerMenuOpen by remember { mutableStateOf(false) }
    var attachSheetOpen by remember { mutableStateOf(false) }
    var attachSubPanel by remember { mutableStateOf("main") } // "main" | "library"
    var isComposerFocused by remember { mutableStateOf(false) }
    var isDictating by remember { mutableStateOf(false) }
    var copiedMessageId by remember { mutableStateOf<String?>(null) }
    var openMoreMsgId by remember { mutableStateOf<String?>(null) }
    var lightboxAttachment by remember { mutableStateOf<AttachmentItem?>(null) }
    val expandedThinkingMap = remember { mutableStateMapOf<String, Boolean>() }
    var pendingCameraUri by remember { mutableStateOf<Uri?>(null) }

    val scrambleSeed by remember { mutableIntStateOf(abs(System.currentTimeMillis().toInt() % 100000)) }
    val listState = rememberLazyListState()
    val hasMessages = activeConversation != null && activeConversation.messages.isNotEmpty()

    val adaptiveRows = remember(
        prefs.focusAreas,
        prefs.habitInteractionCount,
        allConversations.size,
        projects.size,
        scrambleSeed,
        prefs.language
    ) {
        val convSnippets = allConversations.take(6).map { "${it.title} ${it.previewText}" }
        val projSnippets = projects.take(4).map { "${it.name} ${it.goal}" }
        NawakRecommendationEngine.buildZigZagRows(
            prefs = prefs,
            scrambleSeed = scrambleSeed,
            conversationSnippets = convSnippets,
            projectNames = projSnippets
        )
    }

    val photoPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) {
            val att = NawakFileHelper.readAttachmentFromUri(ctx, uri)
            pendingAttachments.add(att.copy(type = "image"))
            attachSheetOpen = false
            attachSubPanel = "main"
            onShowToast("Foto ditambahkan: ${att.name}")
        }
    }

    val cameraLauncher = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val uri = pendingCameraUri
        pendingCameraUri = null
        if (ok && uri != null) {
            val att = NawakFileHelper.readAttachmentFromUri(ctx, uri)
            pendingAttachments.add(att.copy(type = "image", localUri = uri.toString()))
            attachSheetOpen = false
            attachSubPanel = "main"
            onShowToast("Foto kamera dilampirkan.")
        }
    }

    val docPicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            val att = NawakFileHelper.readAttachmentFromUri(ctx, uri)
            pendingAttachments.add(att)
            attachSheetOpen = false
            attachSubPanel = "main"
            onShowToast("Berkas dilampirkan: ${att.name}")
        }
    }

    LaunchedEffect(activeConversation?.messages?.size, isGenerating, activeThinkingStepIndex) {
        val count = activeConversation?.messages?.size ?: 0
        if (count > 0) {
            listState.animateScrollToItem(count - 1)
        }
    }

    fun submitCurrent(overridePrompt: String? = null, candidateId: String? = null) {
        val text = (overridePrompt ?: draftText).trim()
        val atts = pendingAttachments.toList()
        if ((text.isEmpty() && atts.isEmpty()) || isGenerating) return
        val finalText = text.ifEmpty { "Periksa ${atts.joinToString(", ") { it.name }}" }
        onSendMessage(finalText, atts, simulateErrorNext, candidateId)
        if (overridePrompt == null) onDraftChange("")
        pendingAttachments.clear()
        simulateErrorNext = false
        attachSheetOpen = false
        attachSubPanel = "main"
    }

    val popularTopics = listOf(
        Triple(
            "Penulisan & Ide",
            "Susun caption, artikel singkat, dan variasi gaya bahasa.",
            "Buatkan 3 variasi caption Instagram yang hangat untuk kedai kopi lokal."
        ),
        Triple(
            "Dokumen & Kreativitas",
            "Ringkas PDF panjang atau rancang konsep visual poster.",
            "Ringkas dokumen brief Q4 menjadi 4 poin keputusan utama."
        )
    )

    val composerActive = isComposerFocused ||
        draftText.isNotEmpty() ||
        draftText.contains('\n') ||
        pendingAttachments.isNotEmpty() ||
        activeToolMode != null

    val composerRadius by animateDpAsState(
        targetValue = if (composerActive) 22.dp else 28.dp,
        animationSpec = tween(if (prefs.reducedMotion) 0 else 200),
        label = "composerRadius"
    )
    val composerBg by animateColorAsState(
        targetValue = if (composerActive) cs.surfaceContainerHigh else ext.composerSurface,
        animationSpec = tween(if (prefs.reducedMotion) 0 else 200),
        label = "composerBg"
    )
    val composerBorderColor by animateColorAsState(
        targetValue = if (composerActive) cs.primary else cs.outlineVariant,
        animationSpec = tween(if (prefs.reducedMotion) 0 else 200),
        label = "composerBorder"
    )
    val plusRotation by animateFloatAsState(
        targetValue = if (attachSheetOpen) 45f else 0f,
        animationSpec = tween(if (prefs.reducedMotion) 0 else 180),
        label = "plusRotation"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .imePadding()
    ) {
        // Ambient subtle Material You gradient tint at top
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(220.dp)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            cs.primaryContainer.copy(alpha = 0.28f),
                            Color.Transparent
                        )
                    )
                )
        )

        Column(modifier = Modifier.fillMaxSize()) {
            // Clean Borderless Gemini-Style Top Header matching Preview & Web
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.size(40.dp)
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                        contentDescription = "Kembali ke Beranda",
                        tint = cs.onSurface,
                        modifier = Modifier.size(21.dp)
                    )
                }

                if (hasMessages) {
                    Text(
                        text = activeConversation?.title ?: "NawakNgobrol",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = cs.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier
                            .weight(1f, fill = false)
                            .clip(CircleShape)
                            .clickable { headerMenuOpen = true }
                            .padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                } else {
                    Spacer(Modifier.weight(1f))
                }

                Box {
                    IconButton(
                        onClick = { headerMenuOpen = true },
                        modifier = Modifier.size(40.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.MoreHoriz,
                            contentDescription = "Opsi percakapan",
                            tint = cs.onSurface,
                            modifier = Modifier.size(21.dp)
                        )
                    }
                    DropdownMenu(
                        expanded = headerMenuOpen,
                        onDismissRequest = { headerMenuOpen = false }
                    ) {
                        DropdownMenuItem(
                            text = { Text("Obrolan baru") },
                            leadingIcon = { Icon(Icons.Outlined.Add, null, tint = cs.primary) },
                            onClick = {
                                headerMenuOpen = false
                                onNewChat()
                            }
                        )
                        if (activeConversation != null) {
                            DropdownMenuItem(
                                text = { Text(if (activeConversation.pinned) "Lepas sematan" else "Sematkan obrolan") },
                                leadingIcon = { Icon(Icons.Outlined.PushPin, null) },
                                onClick = {
                                    onTogglePin(activeConversation.id)
                                    headerMenuOpen = false
                                }
                            )
                        }
                        DropdownMenuItem(
                            text = {
                                Text(
                                    if (simulateErrorNext) "Simulasi Error: ON" else "Uji Error & Retry (OFF)"
                                )
                            },
                            leadingIcon = { Icon(Icons.Outlined.ErrorOutline, null) },
                            onClick = {
                                simulateErrorNext = !simulateErrorNext
                                headerMenuOpen = false
                                onShowToast(
                                    if (simulateErrorNext) "Simulasi error diaktifkan untuk pesan berikutnya."
                                    else "Simulasi error dimatikan."
                                )
                            }
                        )
                        DropdownMenuItem(
                            text = { Text("Buka NawakVoice") },
                            leadingIcon = { Icon(Icons.Outlined.GraphicEq, null) },
                            onClick = {
                                headerMenuOpen = false
                                onOpenVoice()
                            }
                        )
                    }
                }
            }

            if (!hasMessages) {
                // Clean Empty Welcome View matching Preview & Web
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 16.dp)
                        .padding(top = 8.dp, bottom = 128.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(18.dp)
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        NawakAppIcon(styleId = prefs.appIconStyle, size = 44.dp)
                        Text(
                            text = "Halo, ${prefs.effectiveName}\nAda yang bisa dibantu?",
                            style = MaterialTheme.typography.headlineMedium.copy(
                                fontWeight = FontWeight.Bold,
                                lineHeight = 32.sp
                            ),
                            textAlign = TextAlign.Center,
                            color = cs.onBackground
                        )
                        Text(
                            text = "NawakNgobrol · Mode preview · Simulasi lokal",
                            style = MaterialTheme.typography.labelMedium,
                            color = cs.onSurfaceVariant
                        )
                    }

                    // Adaptive Zig-Zag Auto-Scrambled Recommendation Cards
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = adaptiveRows.second,
                            style = MaterialTheme.typography.labelSmall,
                            color = cs.onSurfaceVariant,
                            modifier = Modifier.padding(horizontal = 4.dp)
                        )

                        adaptiveRows.first.forEachIndexed { rowIdx, row ->
                            val rowArrangement = when (row.alignMode) {
                                0 -> Arrangement.spacedBy(8.dp, Alignment.Start)
                                1 -> Arrangement.spacedBy(8.dp, Alignment.End)
                                else -> Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally)
                            }
                            val padModifier = when (row.alignMode) {
                                0 -> Modifier.padding(start = 2.dp, end = 22.dp)
                                1 -> Modifier.padding(start = 22.dp, end = 2.dp)
                                else -> Modifier.padding(horizontal = 10.dp)
                            }
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .then(padModifier),
                                horizontalArrangement = rowArrangement
                            ) {
                                row.items.forEachIndexed { itemIdx, candidate ->
                                    val yShift = if ((rowIdx + itemIdx) % 2 == 0) (-2).dp else 2.dp
                                    Surface(
                                        onClick = { submitCurrent(candidate.prompt, candidate.id) },
                                        shape = RoundedCornerShape(16.dp),
                                        color = ext.cardSurface(cs.surfaceContainerLow, 0.90f),
                                        border = BorderStroke(1.dp, cs.outlineVariant),
                                        modifier = Modifier.offset(y = yShift)
                                    ) {
                                        Text(
                                            text = candidate.label,
                                            style = MaterialTheme.typography.labelLarge,
                                            color = cs.onSurface,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Topik Populer
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Topik populer",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold
                            )
                            TextButton(onClick = onOpenSkills) {
                                Text("Lihat semua")
                            }
                        }

                        popularTopics.forEachIndexed { idx, (title, desc, prompt) ->
                            val iconBg = if (idx == 0) cs.primary else cs.secondaryContainer
                            val iconFg = if (idx == 0) cs.onPrimary else cs.onSecondaryContainer
                            val icon = if (idx == 0) Icons.Outlined.Edit else Icons.Outlined.AutoAwesome
                            NawakSurfaceCard(
                                onClick = { submitCurrent(prompt, null) },
                                shape = RoundedCornerShape(18.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(34.dp)
                                            .clip(CircleShape)
                                            .background(iconBg),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(icon, null, tint = iconFg, modifier = Modifier.size(18.dp))
                                    }
                                    Column(
                                        modifier = Modifier.weight(1f),
                                        verticalArrangement = Arrangement.spacedBy(2.dp)
                                    ) {
                                        Text(title, style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            desc,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = cs.onSurfaceVariant,
                                            maxLines = 2
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            } else {
                // Gemini-Style Active Message Stream
                val msgs = activeConversation!!.messages
                LazyColumn(
                    state = listState,
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth(),
                    contentPadding = PaddingValues(
                        start = 16.dp,
                        end = 16.dp,
                        top = 12.dp,
                        bottom = if (composerActive) 172.dp else 120.dp
                    ),
                    verticalArrangement = Arrangement.spacedBy(20.dp)
                ) {
                    items(msgs, key = { it.id }) { msg ->
                        val isLastMessage = msgs.lastOrNull()?.id == msg.id
                        if (msg.role == "user") {
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalAlignment = Alignment.End,
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                if (msg.attachments.isNotEmpty()) {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End),
                                        modifier = Modifier.fillMaxWidth(0.86f)
                                    ) {
                                        msg.attachments.forEach { att ->
                                            val thumbBmp = rememberUriThumbnail(att.localUri, 360)
                                            if (att.type == "image" && thumbBmp != null) {
                                                Surface(
                                                    onClick = { lightboxAttachment = att },
                                                    shape = RoundedCornerShape(16.dp),
                                                    border = BorderStroke(1.dp, cs.outlineVariant),
                                                    modifier = Modifier.size(96.dp)
                                                ) {
                                                    Image(
                                                        bitmap = thumbBmp,
                                                        contentDescription = att.name,
                                                        contentScale = ContentScale.Crop,
                                                        modifier = Modifier.fillMaxSize()
                                                    )
                                                }
                                            } else {
                                                NawakSurfaceCard(
                                                    shape = RoundedCornerShape(16.dp),
                                                    modifier = Modifier.widthIn(max = 230.dp)
                                                ) {
                                                    Row(
                                                        modifier = Modifier.padding(10.dp),
                                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                                        verticalAlignment = Alignment.CenterVertically
                                                    ) {
                                                        Box(
                                                            modifier = Modifier
                                                                .size(32.dp)
                                                                .clip(RoundedCornerShape(10.dp))
                                                                .background(cs.primaryContainer),
                                                            contentAlignment = Alignment.Center
                                                        ) {
                                                            Icon(
                                                                imageVector = when (att.type) {
                                                                    "image" -> Icons.Outlined.Image
                                                                    "code" -> Icons.Outlined.Code
                                                                    else -> Icons.Outlined.AttachFile
                                                                },
                                                                contentDescription = null,
                                                                tint = cs.onPrimaryContainer,
                                                                modifier = Modifier.size(16.dp)
                                                            )
                                                        }
                                                        Column(modifier = Modifier.weight(1f, fill = false)) {
                                                            Text(
                                                                att.name,
                                                                style = MaterialTheme.typography.labelMedium,
                                                                maxLines = 1,
                                                                overflow = TextOverflow.Ellipsis
                                                            )
                                                            Text(
                                                                att.sizeLabel,
                                                                style = MaterialTheme.typography.labelSmall,
                                                                color = cs.onSurfaceVariant
                                                            )
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                toolMetaFor(msg.toolMode)?.let { tool ->
                                    Surface(
                                        shape = CircleShape,
                                        color = cs.secondaryContainer,
                                        contentColor = cs.onSecondaryContainer
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Icon(tool.icon, null, modifier = Modifier.size(13.dp))
                                            Text(tool.label, style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                }

                                Surface(
                                    shape = RoundedCornerShape(
                                        topStart = 22.dp,
                                        topEnd = 22.dp,
                                        bottomStart = 22.dp,
                                        bottomEnd = 6.dp
                                    ),
                                    color = ext.chatUserBubble,
                                    contentColor = ext.onChatUserBubble,
                                    modifier = Modifier.widthIn(max = 300.dp)
                                ) {
                                    Text(
                                        text = msg.content,
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            fontSize = 15.sp,
                                            lineHeight = 22.sp
                                        ),
                                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)
                                    )
                                }
                            }
                        } else {
                            // Assistant Response: Gemini Collapsible Thinking + Unboxed Cardless Prose + Gemini Action Row
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 2.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                if (msg.status == "error") {
                                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Icon(Icons.Outlined.ErrorOutline, null, tint = cs.error, modifier = Modifier.size(18.dp))
                                            Text(
                                                "Gagal memuat balasan preview",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = cs.error
                                            )
                                        }
                                        Text(
                                            text = msg.content,
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = cs.onSurface
                                        )
                                        Button(
                                            onClick = { onRetryLast(activeConversation.id) },
                                            shape = CircleShape,
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = cs.error,
                                                contentColor = cs.onError
                                            )
                                        ) {
                                            Icon(Icons.Outlined.Refresh, null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(6.dp))
                                            Text("Coba lagi")
                                        }
                                    }
                                } else {
                                    // Collapsible Gemini Thinking Process Disclosure
                                    if (msg.thinkingSteps.isNotEmpty()) {
                                        val expanded = expandedThinkingMap[msg.id] == true
                                        val chevronDeg by animateFloatAsState(
                                            targetValue = if (expanded) 90f else 0f,
                                            animationSpec = tween(160),
                                            label = "thinkChevron"
                                        )
                                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Row(
                                                modifier = Modifier
                                                    .clip(RoundedCornerShape(12.dp))
                                                    .clickable { expandedThinkingMap[msg.id] = !expanded }
                                                    .padding(vertical = 4.dp, horizontal = 2.dp),
                                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Outlined.AutoAwesome,
                                                    contentDescription = null,
                                                    tint = cs.primary,
                                                    modifier = Modifier.size(15.dp)
                                                )
                                                Text(
                                                    text = msg.thinkingSummary
                                                        ?: "Menampilkan proses berpikir · ${msg.thinkingSteps.size} langkah",
                                                    style = MaterialTheme.typography.labelMedium,
                                                    color = cs.onSurfaceVariant,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    modifier = Modifier.weight(1f, fill = false)
                                                )
                                                Icon(
                                                    imageVector = Icons.Outlined.ChevronRight,
                                                    contentDescription = null,
                                                    tint = cs.onSurfaceVariant,
                                                    modifier = Modifier
                                                        .size(16.dp)
                                                        .rotate(chevronDeg)
                                                )
                                            }

                                            if (expanded) {
                                                Surface(
                                                    shape = RoundedCornerShape(16.dp),
                                                    color = cs.surfaceContainerLow,
                                                    border = BorderStroke(1.dp, cs.outlineVariant),
                                                    modifier = Modifier.fillMaxWidth()
                                                ) {
                                                    Column(
                                                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                                        verticalArrangement = Arrangement.spacedBy(10.dp)
                                                    ) {
                                                        msg.thinkingSteps.forEachIndexed { idx, step ->
                                                            Row(
                                                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                                                verticalAlignment = Alignment.Top
                                                            ) {
                                                                Column(
                                                                    horizontalAlignment = Alignment.CenterHorizontally,
                                                                    modifier = Modifier.padding(top = 5.dp)
                                                                ) {
                                                                    Box(
                                                                        modifier = Modifier
                                                                            .size(8.dp)
                                                                            .clip(CircleShape)
                                                                            .background(cs.primary)
                                                                    )
                                                                    if (idx < msg.thinkingSteps.lastIndex) {
                                                                        Box(
                                                                            modifier = Modifier
                                                                                .padding(top = 4.dp)
                                                                                .width(1.dp)
                                                                                .height(22.dp)
                                                                                .background(cs.outlineVariant)
                                                                        )
                                                                    }
                                                                }
                                                                Column(
                                                                    modifier = Modifier.weight(1f),
                                                                    verticalArrangement = Arrangement.spacedBy(2.dp)
                                                                ) {
                                                                    Text(
                                                                        step.title,
                                                                        style = MaterialTheme.typography.labelMedium,
                                                                        fontWeight = FontWeight.SemiBold,
                                                                        color = cs.onSurface
                                                                    )
                                                                    Text(
                                                                        step.detail,
                                                                        style = MaterialTheme.typography.bodySmall,
                                                                        color = cs.onSurfaceVariant
                                                                    )
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }

                                    // Unboxed Clean Cardless Prose
                                    FormattedMarkdownText(
                                        text = msg.content,
                                        color = cs.onBackground
                                    )

                                    msg.imagePreviewLabel?.let { previewDesc ->
                                        Surface(
                                            shape = RoundedCornerShape(16.dp),
                                            color = cs.surfaceContainerLow,
                                            border = BorderStroke(1.dp, cs.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(12.dp),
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
                                                    Icon(Icons.Outlined.Image, null, tint = cs.onPrimaryContainer)
                                                }
                                                Text(
                                                    previewDesc,
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = cs.onSurfaceVariant,
                                                    modifier = Modifier.weight(1f)
                                                )
                                            }
                                        }
                                    }

                                    msg.codeBlock?.let { cb ->
                                        Surface(
                                            shape = RoundedCornerShape(16.dp),
                                            color = cs.surfaceContainerLowest,
                                            border = BorderStroke(1.dp, cs.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column {
                                                Row(
                                                    modifier = Modifier
                                                        .fillMaxWidth()
                                                        .background(cs.surfaceContainer)
                                                        .padding(horizontal = 14.dp, vertical = 8.dp),
                                                    horizontalArrangement = Arrangement.SpaceBetween,
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Text(
                                                        cb.language,
                                                        style = MaterialTheme.typography.labelSmall,
                                                        fontFamily = JetBrainsMonoFamily,
                                                        color = cs.onSurfaceVariant
                                                    )
                                                    Row(
                                                        modifier = Modifier
                                                            .clip(RoundedCornerShape(8.dp))
                                                            .clickable {
                                                                clipboard.setText(AnnotatedString(cb.code))
                                                                onShowToast("Kode disalin ke papan klip.")
                                                            }
                                                            .padding(horizontal = 6.dp, vertical = 2.dp),
                                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                                        verticalAlignment = Alignment.CenterVertically
                                                    ) {
                                                        Icon(Icons.Outlined.ContentCopy, null, tint = cs.primary, modifier = Modifier.size(14.dp))
                                                        Text("Salin kode", style = MaterialTheme.typography.labelSmall, color = cs.primary)
                                                    }
                                                }
                                                HorizontalDivider(color = cs.outlineVariant)
                                                Text(
                                                    cb.code,
                                                    fontFamily = JetBrainsMonoFamily,
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = cs.onSurface,
                                                    modifier = Modifier.padding(14.dp)
                                                )
                                            }
                                        }
                                    }

                                    msg.artifact?.let { art ->
                                        Surface(
                                            onClick = { onPreviewArtifact(art) },
                                            shape = RoundedCornerShape(16.dp),
                                            color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                                            border = BorderStroke(1.dp, cs.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(14.dp),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Row(
                                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    modifier = Modifier.weight(1f)
                                                ) {
                                                    Icon(Icons.Outlined.Description, null, tint = cs.primary, modifier = Modifier.size(20.dp))
                                                    Column {
                                                        Text(art.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                        Text(art.summary, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                    }
                                                }
                                                Icon(Icons.AutoMirrored.Outlined.ArrowForward, null, tint = cs.onSurfaceVariant, modifier = Modifier.size(18.dp))
                                            }
                                        }
                                    }

                                    // Exact Gemini Action Bar (👍 👎 Share Copy ⋯ left + 🔊 TTS right)
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Row(
                                            horizontalArrangement = Arrangement.spacedBy(2.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            IconButton(
                                                onClick = {
                                                    onFeedback(
                                                        activeConversation.id,
                                                        msg.id,
                                                        if (msg.feedback == "like") null else "like"
                                                    )
                                                },
                                                modifier = Modifier.size(34.dp)
                                            ) {
                                                Icon(
                                                    Icons.Outlined.ThumbUp,
                                                    contentDescription = "Suka",
                                                    tint = if (msg.feedback == "like") cs.primary else cs.onSurfaceVariant,
                                                    modifier = Modifier.size(17.dp)
                                                )
                                            }
                                            IconButton(
                                                onClick = {
                                                    onFeedback(
                                                        activeConversation.id,
                                                        msg.id,
                                                        if (msg.feedback == "dislike") null else "dislike"
                                                    )
                                                },
                                                modifier = Modifier.size(34.dp)
                                            ) {
                                                Icon(
                                                    Icons.Outlined.ThumbDown,
                                                    contentDescription = "Kurang sesuai",
                                                    tint = if (msg.feedback == "dislike") cs.error else cs.onSurfaceVariant,
                                                    modifier = Modifier.size(17.dp)
                                                )
                                            }
                                            IconButton(
                                                onClick = {
                                                    NawakFileHelper.sharePlainText(ctx, msg.content)
                                                },
                                                modifier = Modifier.size(34.dp)
                                            ) {
                                                Icon(
                                                    Icons.Outlined.Share,
                                                    contentDescription = "Bagikan",
                                                    tint = cs.onSurfaceVariant,
                                                    modifier = Modifier.size(17.dp)
                                                )
                                            }
                                            IconButton(
                                                onClick = {
                                                    clipboard.setText(AnnotatedString(msg.content))
                                                    copiedMessageId = msg.id
                                                    onShowToast("Teks disalin ke papan klip.")
                                                },
                                                modifier = Modifier.size(34.dp)
                                            ) {
                                                Icon(
                                                    if (copiedMessageId == msg.id) Icons.Outlined.Check else Icons.Outlined.ContentCopy,
                                                    contentDescription = "Salin",
                                                    tint = if (copiedMessageId == msg.id) ext.success else cs.onSurfaceVariant,
                                                    modifier = Modifier.size(17.dp)
                                                )
                                            }
                                            Box {
                                                IconButton(
                                                    onClick = { openMoreMsgId = msg.id },
                                                    modifier = Modifier.size(34.dp)
                                                ) {
                                                    Icon(
                                                        Icons.Outlined.MoreHoriz,
                                                        contentDescription = "Opsi lanjutan",
                                                        tint = cs.onSurfaceVariant,
                                                        modifier = Modifier.size(17.dp)
                                                    )
                                                }
                                                DropdownMenu(
                                                    expanded = openMoreMsgId == msg.id,
                                                    onDismissRequest = { openMoreMsgId = null }
                                                ) {
                                                    DropdownMenuItem(
                                                        text = { Text("Buat ulang respons") },
                                                        leadingIcon = { Icon(Icons.Outlined.Refresh, null, tint = cs.primary) },
                                                        onClick = {
                                                            openMoreMsgId = null
                                                            onRegenerate(activeConversation.id, msg.id)
                                                        }
                                                    )
                                                    DropdownMenuItem(
                                                        text = { Text("Lanjutkan di NawakStudio") },
                                                        leadingIcon = { Icon(Icons.Outlined.Layers, null, tint = cs.primary) },
                                                        onClick = {
                                                            openMoreMsgId = null
                                                            val firstPrompt = msgs.firstOrNull { it.role == "user" }?.content ?: activeConversation.title
                                                            onEscalateToStudio(firstPrompt)
                                                        }
                                                    )
                                                }
                                            }
                                        }

                                        IconButton(
                                            onClick = {
                                                val ok = if (speakingMessageId == msg.id) {
                                                    speechController.stopSpeaking()
                                                    true
                                                } else {
                                                    speechController.speak(msg.id, msg.content, prefs)
                                                }
                                                if (!ok) {
                                                    onShowToast("Text-to-Speech perangkat tidak tersedia.")
                                                }
                                            },
                                            modifier = Modifier.size(34.dp)
                                        ) {
                                            Icon(
                                                Icons.AutoMirrored.Outlined.VolumeUp,
                                                contentDescription = "Bacakan",
                                                tint = if (speakingMessageId == msg.id) cs.primary else cs.onSurfaceVariant,
                                                modifier = Modifier.size(18.dp)
                                            )
                                        }
                                    }

                                    if (isLastMessage && !isGenerating) {
                                        Text(
                                            text = "NawakAi adalah simulasi AI lokal dan dapat melakukan kesalahan.",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = cs.onSurfaceVariant.copy(alpha = 0.78f)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Live Gemini Thinking Process Timeline Block
                    if (isGenerating) {
                        item(key = "live-thinking") {
                            LiveThinkingBlock(
                                steps = liveThinkingSteps,
                                activeStepIndex = activeThinkingStepIndex,
                                reducedMotion = prefs.reducedMotion
                            )
                        }
                    }
                }
            }
        }

        // Bottom Floating Transparent Gemini-Exact Dynamic Chatbox (Detached '+' Circle + Morphing Pill)
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(Color.Transparent)
                .padding(horizontal = 14.dp, vertical = 12.dp)
        ) {
            val canSend = draftText.isNotBlank() || pendingAttachments.isNotEmpty()
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.Bottom
            ) {
                // Detached Circular '+' Button
                Surface(
                    onClick = {
                        attachSubPanel = "main"
                        attachSheetOpen = !attachSheetOpen
                    },
                    shape = CircleShape,
                    color = if (attachSheetOpen) cs.primaryContainer else ext.composerSurface,
                    contentColor = if (attachSheetOpen) cs.onPrimaryContainer else cs.onSurface,
                    border = BorderStroke(
                        1.dp,
                        if (attachSheetOpen) cs.primary else cs.outlineVariant
                    ),
                    shadowElevation = 2.dp,
                    modifier = Modifier.size(52.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Outlined.Add,
                            contentDescription = if (attachSheetOpen) "Tutup menu lampiran" else "Buka menu lampiran",
                            modifier = Modifier
                                .size(22.dp)
                                .rotate(plusRotation)
                        )
                    }
                }

                // Gemini Morphing Chatbox Surface
                Surface(
                    shape = RoundedCornerShape(composerRadius),
                    color = composerBg,
                    border = BorderStroke(if (composerActive) 1.5.dp else 1.dp, composerBorderColor),
                    shadowElevation = if (composerActive) 5.dp else 1.dp,
                    modifier = Modifier
                        .weight(1f)
                        .animateContentSize(tween(if (prefs.reducedMotion) 0 else 180))
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(
                                start = if (composerActive) 14.dp else 16.dp,
                                end = if (composerActive) 10.dp else 6.dp,
                                top = if (composerActive) 10.dp else 6.dp,
                                bottom = if (composerActive) 8.dp else 6.dp
                            ),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        // Inline Attachment Thumbnail Strip
                        if (pendingAttachments.isNotEmpty()) {
                            LazyRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                items(pendingAttachments, key = { it.id }) { att ->
                                    val thumbBmp = rememberUriThumbnail(att.localUri, 240)
                                    Box(modifier = Modifier.padding(top = 4.dp, end = 4.dp)) {
                                        if (att.type == "image" && thumbBmp != null) {
                                            Surface(
                                                onClick = { lightboxAttachment = att },
                                                shape = RoundedCornerShape(14.dp),
                                                border = BorderStroke(1.dp, cs.outlineVariant),
                                                modifier = Modifier.size(58.dp)
                                            ) {
                                                Image(
                                                    bitmap = thumbBmp,
                                                    contentDescription = att.name,
                                                    contentScale = ContentScale.Crop,
                                                    modifier = Modifier.fillMaxSize()
                                                )
                                            }
                                        } else {
                                            Surface(
                                                shape = RoundedCornerShape(14.dp),
                                                color = cs.surfaceContainer,
                                                border = BorderStroke(1.dp, cs.outlineVariant),
                                                modifier = Modifier
                                                    .height(58.dp)
                                                    .widthIn(min = 136.dp, max = 185.dp)
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(horizontal = 10.dp),
                                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Box(
                                                        modifier = Modifier
                                                            .size(30.dp)
                                                            .clip(RoundedCornerShape(8.dp))
                                                            .background(cs.primaryContainer),
                                                        contentAlignment = Alignment.Center
                                                    ) {
                                                        Text(
                                                            text = when (att.type) {
                                                                "pdf" -> "PDF"
                                                                "code" -> "CODE"
                                                                "image" -> "IMG"
                                                                else -> "DOC"
                                                            },
                                                            style = MaterialTheme.typography.labelSmall.copy(
                                                                fontSize = 9.sp,
                                                                fontWeight = FontWeight.Bold
                                                            ),
                                                            color = cs.onPrimaryContainer
                                                        )
                                                    }
                                                    Column(modifier = Modifier.padding(end = 10.dp)) {
                                                        Text(
                                                            att.name,
                                                            style = MaterialTheme.typography.labelMedium,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis
                                                        )
                                                        Text(
                                                            att.sizeLabel,
                                                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                                                            color = cs.onSurfaceVariant
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                        // Remove Thumbnail 'X' Badge
                                        Surface(
                                            onClick = { pendingAttachments.remove(att) },
                                            shape = CircleShape,
                                            color = cs.inverseSurface,
                                            contentColor = cs.inverseOnSurface,
                                            modifier = Modifier
                                                .align(Alignment.TopEnd)
                                                .offset(x = 5.dp, y = (-5).dp)
                                                .size(20.dp)
                                        ) {
                                            Box(contentAlignment = Alignment.Center) {
                                                Icon(Icons.Outlined.Close, "Hapus", modifier = Modifier.size(12.dp))
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        if (composerActive) {
                            // Expanded / Focused Multi-line Layout matching Gemini recording
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 34.dp, max = 148.dp)
                                    .padding(vertical = 2.dp),
                                contentAlignment = Alignment.CenterStart
                            ) {
                                if (draftText.isEmpty()) {
                                    Text(
                                        text = "Tanya Nawak...",
                                        style = MaterialTheme.typography.bodyLarge.copy(fontSize = 15.sp),
                                        color = cs.onSurfaceVariant.copy(alpha = 0.7f)
                                    )
                                }
                                BasicTextField(
                                    value = draftText,
                                    onValueChange = onDraftChange,
                                    textStyle = MaterialTheme.typography.bodyLarge.copy(
                                        color = cs.onSurface,
                                        fontSize = 15.sp,
                                        lineHeight = 22.sp
                                    ),
                                    cursorBrush = SolidColor(cs.primary),
                                    maxLines = 6,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .onFocusChanged { isComposerFocused = it.isFocused }
                                )
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                val tool = toolMetaFor(activeToolMode)
                                if (tool != null) {
                                    Surface(
                                        shape = CircleShape,
                                        color = cs.primaryContainer,
                                        contentColor = cs.onPrimaryContainer,
                                        modifier = Modifier.weight(1f, fill = false)
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(start = 10.dp, end = 6.dp, top = 5.dp, bottom = 5.dp),
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Icon(tool.icon, null, modifier = Modifier.size(14.dp))
                                            Text(
                                                tool.label,
                                                style = MaterialTheme.typography.labelMedium,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                                modifier = Modifier.weight(1f, fill = false)
                                            )
                                            Icon(
                                                Icons.Outlined.Close,
                                                contentDescription = "Hapus mode alat",
                                                modifier = Modifier
                                                    .size(15.dp)
                                                    .clip(CircleShape)
                                                    .clickable { onSelectToolMode(null) }
                                            )
                                        }
                                    }
                                } else {
                                    Text(
                                        text = if (prefs.personalIntelligence) "Kecerdasan Personal aktif" else "Mode lokal",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = cs.onSurfaceVariant.copy(alpha = 0.78f),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f)
                                    )
                                }

                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    ComposerActionButtons(
                                        isDictating = isDictating,
                                        isGenerating = isGenerating,
                                        canSend = canSend,
                                        onToggleMic = {
                                            if (isDictating) {
                                                speechController.stopDictation()
                                                isDictating = false
                                            } else {
                                                val started = speechController.startDictation(
                                                    languageCode = prefs.resolvedLanguage(),
                                                    onPartial = { txt -> onDraftChange(txt) },
                                                    onFinal = { txt ->
                                                        val merged = if (draftText.isBlank()) txt else "$draftText $txt"
                                                        onDraftChange(merged)
                                                        isDictating = false
                                                    },
                                                    onError = {
                                                        isDictating = false
                                                        onOpenVoice()
                                                    }
                                                )
                                                if (started) isDictating = true else onOpenVoice()
                                            }
                                        },
                                        onPrimaryClick = {
                                            when {
                                                isGenerating -> onStopGenerating()
                                                canSend -> submitCurrent()
                                                else -> onOpenVoice()
                                            }
                                        }
                                    )
                                }
                            }
                        } else {
                            // Idle Single-Line Compact Gemini Pill
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 40.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .padding(vertical = 4.dp),
                                    contentAlignment = Alignment.CenterStart
                                ) {
                                    if (draftText.isEmpty()) {
                                        Text(
                                            text = "Tanya Nawak...",
                                            style = MaterialTheme.typography.bodyLarge.copy(fontSize = 15.sp),
                                            color = cs.onSurfaceVariant.copy(alpha = 0.7f),
                                            maxLines = 1
                                        )
                                    }
                                    BasicTextField(
                                        value = draftText,
                                        onValueChange = onDraftChange,
                                        textStyle = MaterialTheme.typography.bodyLarge.copy(
                                            color = cs.onSurface,
                                            fontSize = 15.sp
                                        ),
                                        cursorBrush = SolidColor(cs.primary),
                                        singleLine = true,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .onFocusChanged { isComposerFocused = it.isFocused }
                                    )
                                }

                                ComposerActionButtons(
                                    isDictating = isDictating,
                                    isGenerating = isGenerating,
                                    canSend = canSend,
                                    onToggleMic = {
                                        if (isDictating) {
                                            speechController.stopDictation()
                                            isDictating = false
                                        } else {
                                            val started = speechController.startDictation(
                                                languageCode = prefs.resolvedLanguage(),
                                                onPartial = { txt -> onDraftChange(txt) },
                                                onFinal = { txt ->
                                                    val merged = if (draftText.isBlank()) txt else "$draftText $txt"
                                                    onDraftChange(merged)
                                                    isDictating = false
                                                },
                                                onError = {
                                                    isDictating = false
                                                    onOpenVoice()
                                                }
                                            )
                                            if (started) isDictating = true else onOpenVoice()
                                        }
                                    },
                                    onPrimaryClick = {
                                        when {
                                            isGenerating -> onStopGenerating()
                                            canSend -> submitCurrent()
                                            else -> onOpenVoice()
                                        }
                                    }
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // Gemini '+' Modal Bottom Sheet (Foto, Kamera, File, Library + 4 Tool Rows + Kecerdasan Personal Labs Switch)
    if (attachSheetOpen) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = {
                attachSheetOpen = false
                attachSubPanel = "main"
            },
            sheetState = sheetState,
            shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
            containerColor = cs.surfaceContainerLow,
            dragHandle = {
                Box(
                    modifier = Modifier
                        .padding(top = 10.dp, bottom = 6.dp)
                        .width(36.dp)
                        .height(4.dp)
                        .clip(CircleShape)
                        .background(cs.outline.copy(alpha = 0.45f))
                )
            }
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .padding(bottom = 26.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                if (attachSubPanel == "library") {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        IconButton(onClick = { attachSubPanel = "main" }, modifier = Modifier.size(34.dp)) {
                            Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Kembali", modifier = Modifier.size(18.dp))
                        }
                        Text("Pilih dari Library & Sampel", style = MaterialTheme.typography.titleMedium)
                    }
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(max = 280.dp)
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        library.forEach { lib ->
                            Surface(
                                onClick = {
                                    val att = AttachmentItem(
                                        id = "lib-att-${lib.id}",
                                        name = lib.title,
                                        type = when (lib.kind) {
                                            "image" -> "image"
                                            "code" -> "code"
                                            else -> "text"
                                        },
                                        sizeLabel = lib.sizeLabel,
                                        previewSummary = lib.content.take(100)
                                    )
                                    if (pendingAttachments.none { it.id == att.id }) {
                                        pendingAttachments.add(att)
                                    }
                                    attachSheetOpen = false
                                    attachSubPanel = "main"
                                },
                                shape = RoundedCornerShape(16.dp),
                                color = cs.surfaceContainer,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(lib.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text("${lib.kind} · ${lib.sizeLabel}", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                    }
                                    Icon(Icons.Outlined.Add, null, tint = cs.primary, modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                        NawakDemoSeed.sampleAttachments.forEach { sample ->
                            Surface(
                                onClick = {
                                    if (pendingAttachments.none { it.id == sample.id }) {
                                        pendingAttachments.add(sample)
                                    }
                                    attachSheetOpen = false
                                    attachSubPanel = "main"
                                },
                                shape = RoundedCornerShape(16.dp),
                                color = cs.surfaceContainer,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(sample.name, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text("Sampel · ${sample.sizeLabel}", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                    }
                                    Icon(Icons.Outlined.Add, null, tint = cs.primary, modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                    }
                } else {
                    // Top 4 Media Cards (Foto, Kamera, File, Library)
                    val topTiles = listOf(
                        Triple("Foto", Icons.Outlined.Image) {
                            photoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        },
                        Triple("Kamera", Icons.Outlined.CameraAlt) {
                            val uri = NawakFileHelper.createCameraPhotoUri(ctx)
                            if (uri != null) {
                                pendingCameraUri = uri
                                cameraLauncher.launch(uri)
                            } else {
                                onShowToast("Gagal menyiapkan berkas kamera sementara.")
                            }
                        },
                        Triple("File", Icons.Outlined.AttachFile) {
                            docPicker.launch(arrayOf("*/*"))
                        },
                        Triple("Library", Icons.Outlined.FolderOpen) {
                            attachSubPanel = "library"
                        }
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        topTiles.forEach { (label, icon, action) ->
                            Surface(
                                onClick = action,
                                shape = RoundedCornerShape(20.dp),
                                color = cs.surfaceContainer,
                                modifier = Modifier.weight(1f)
                            ) {
                                Column(
                                    modifier = Modifier.padding(vertical = 14.dp, horizontal = 6.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(icon, null, tint = cs.onSurface, modifier = Modifier.size(21.dp))
                                    Text(label, style = MaterialTheme.typography.labelMedium, maxLines = 1)
                                }
                            }
                        }
                    }

                    // 4 Tool Rows
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        TOOL_MODES.forEach { meta ->
                            val selected = activeToolMode == meta.id
                            Surface(
                                onClick = {
                                    onSelectToolMode(if (selected) null else meta.id)
                                    attachSheetOpen = false
                                },
                                shape = RoundedCornerShape(16.dp),
                                color = if (selected) cs.primaryContainer else Color.Transparent,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = meta.icon,
                                        contentDescription = null,
                                        tint = if (selected) cs.primary else cs.onSurfaceVariant,
                                        modifier = Modifier.size(20.dp)
                                    )
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            meta.label,
                                            style = MaterialTheme.typography.titleSmall,
                                            color = if (selected) cs.onPrimaryContainer else cs.onSurface
                                        )
                                        Text(
                                            meta.subtitle,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = if (selected) cs.onPrimaryContainer.copy(alpha = 0.85f) else cs.onSurfaceVariant,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }
                        }
                    }

                    HorizontalDivider(color = ext.divider)

                    // Kecerdasan Personal [Labs] Toggle
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 10.dp, vertical = 2.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Outlined.AutoAwesome, null, tint = cs.primary, modifier = Modifier.size(20.dp))
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Kecerdasan Personal", style = MaterialTheme.typography.titleSmall)
                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = cs.secondaryContainer,
                                    contentColor = cs.onSecondaryContainer
                                ) {
                                    Text(
                                        "Labs",
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.SemiBold
                                        ),
                                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                                    )
                                }
                            }
                        }
                        Switch(
                            checked = prefs.personalIntelligence,
                            onCheckedChange = { enabled ->
                                onUpdatePrefs(prefs.copy(personalIntelligence = enabled))
                            }
                        )
                    }
                }
            }
        }
    }

    // Fullscreen Lightbox Dialog for Attached Photos
    lightboxAttachment?.let { att ->
        val fullBmp = rememberUriThumbnail(att.localUri, 1280)
        Dialog(
            onDismissRequest = { lightboxAttachment = null },
            properties = DialogProperties(usePlatformDefaultWidth = false)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.90f))
                    .clickable { lightboxAttachment = null }
                    .padding(16.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .align(Alignment.TopCenter),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        att.name,
                        color = Color.White,
                        style = MaterialTheme.typography.titleSmall,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = { lightboxAttachment = null }) {
                        Icon(Icons.Outlined.Close, "Tutup", tint = Color.White)
                    }
                }
                if (fullBmp != null) {
                    Image(
                        bitmap = fullBmp,
                        contentDescription = att.name,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .align(Alignment.Center)
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                    )
                } else {
                    Text(
                        "${att.name} (${att.sizeLabel})",
                        color = Color.White,
                        style = MaterialTheme.typography.bodyLarge,
                        modifier = Modifier.align(Alignment.Center)
                    )
                }
            }
        }
    }
}

@Composable
private fun ComposerActionButtons(
    isDictating: Boolean,
    isGenerating: Boolean,
    canSend: Boolean,
    onToggleMic: () -> Unit,
    onPrimaryClick: () -> Unit
) {
    val cs = MaterialTheme.colorScheme
    Surface(
        onClick = onToggleMic,
        shape = CircleShape,
        color = if (isDictating) cs.errorContainer else Color.Transparent,
        contentColor = if (isDictating) cs.onErrorContainer else cs.onSurfaceVariant,
        modifier = Modifier.size(36.dp)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(
                imageVector = if (isDictating) Icons.Outlined.MicOff else Icons.Outlined.Mic,
                contentDescription = if (isDictating) "Hentikan dikte" else "Dikte suara",
                modifier = Modifier.size(19.dp)
            )
        }
    }

    Spacer(Modifier.width(2.dp))

    Surface(
        onClick = onPrimaryClick,
        shape = CircleShape,
        color = when {
            isGenerating -> cs.surfaceContainerHighest
            canSend -> cs.primary
            else -> cs.surfaceContainer
        },
        contentColor = when {
            isGenerating -> cs.onSurface
            canSend -> cs.onPrimary
            else -> cs.onSurface
        },
        modifier = Modifier.size(36.dp)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(
                imageVector = when {
                    isGenerating -> Icons.Outlined.Stop
                    canSend -> Icons.Outlined.ArrowUpward
                    else -> Icons.Outlined.GraphicEq
                },
                contentDescription = when {
                    isGenerating -> "Hentikan respons"
                    canSend -> "Kirim pesan"
                    else -> "Buka NawakVoice"
                },
                modifier = Modifier.size(18.dp)
            )
        }
    }
}

@Composable
private fun LiveThinkingBlock(
    steps: List<ThinkingStep>,
    activeStepIndex: Int,
    reducedMotion: Boolean
) {
    val cs = MaterialTheme.colorScheme
    val pulse = if (reducedMotion) 1f else {
        val inf = rememberInfiniteTransition(label = "thinkPulse")
        val p by inf.animateFloat(
            initialValue = 0.45f,
            targetValue = 1.0f,
            animationSpec = infiniteRepeatable(tween(750), RepeatMode.Reverse),
            label = "pulseAlpha"
        )
        p
    }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        cs.primaryContainer.copy(alpha = 0.72f),
                        Color.Transparent
                    )
                )
            )
            .padding(14.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = Icons.Outlined.AutoAwesome,
                    contentDescription = null,
                    tint = cs.primary,
                    modifier = Modifier
                        .size(17.dp)
                        .alpha(pulse)
                )
                Text(
                    text = "Sedang berpikir",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold,
                    color = cs.onSurface
                )
            }

            if (steps.isNotEmpty()) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    steps.forEachIndexed { idx, step ->
                        if (idx <= activeStepIndex) {
                            val isCurrent = idx == activeStepIndex
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalAlignment = Alignment.Top
                            ) {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    modifier = Modifier.padding(top = 5.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(8.dp)
                                            .clip(CircleShape)
                                            .background(if (isCurrent) cs.primary else cs.outline)
                                            .alpha(if (isCurrent) pulse else 0.75f)
                                    )
                                    if (idx < activeStepIndex) {
                                        Box(
                                            modifier = Modifier
                                                .padding(top = 4.dp)
                                                .width(1.dp)
                                                .height(18.dp)
                                                .background(cs.outlineVariant)
                                        )
                                    }
                                }
                                Column(
                                    modifier = Modifier.weight(1f),
                                    verticalArrangement = Arrangement.spacedBy(2.dp)
                                ) {
                                    Text(
                                        text = step.title,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = if (isCurrent) FontWeight.SemiBold else FontWeight.Medium,
                                        color = if (isCurrent) cs.onSurface else cs.onSurfaceVariant.copy(alpha = 0.78f)
                                    )
                                    if (isCurrent) {
                                        Text(
                                            text = step.detail,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = cs.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
