package com.nawakai.fsw.ui

import android.os.Build
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material.icons.filled.Update
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.R
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.ui.theme.LocalNawakColors
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakThemeMode
import kotlinx.coroutines.launch

private enum class WorkDestination { CHAT, STUDIO }

private data class ChatTurn(
    val prompt: String,
    val destination: WorkDestination,
    val routingReason: String,
    val attachmentTag: String? = null
)

private data class StudioProjectItem(
    val id: String,
    val title: String,
    val category: String,
    val summary: String,
    val status: String
)

private enum class StudioInnerTab(val label: String) {
    FILES("Files"),
    BRIEF("Brief"),
    PREVIEW("Preview"),
    ACTIVITY("Activity")
}

private enum class VoiceSessionState(val title: String, val hint: String) {
    IDLE("Siap mendengarkan", "Ketuk mikrofon untuk mulai percakapan suara (simulasi)."),
    LISTENING("Mendengarkan...", "Bicara santai — orb bereaksi mengikuti simulasi suara."),
    SPEAKING("Nawak menjawab...", "Membacakan ringkasan & ide workspace untukmu."),
    PAUSED("Sesi dijeda", "Ketuk play untuk melanjutkan interaksi suara.")
}

private enum class Destination(val label: String) {
    HOME("Beranda"),
    CHAT("NawakNgobrol"),
    STUDIO("NawakStudio"),
    VOICE("NawakVoice"),
    SKILLS("Skills"),
    SETTINGS("Settings")
}

private enum class SettingsSubPage(val title: String) {
    ROOT("Pengaturan"),
    THEME("Personalisasi & Tema"),
    ICON("Ikon Aplikasi"),
    LANGUAGE("Bahasa & Wilayah"),
    ABOUT("Tentang & Pembaruan")
}

/** Lightweight local routing preview. Real agent orchestration is intentionally deferred. */
private fun previewRoute(prompt: String): Pair<WorkDestination, String> {
    val normalized = prompt.lowercase()
    val studioKeywords = listOf(
        "buat aplikasi", "aplikasi android", "buat apk", "file apk", "website",
        "web app", "buat game", "game android", "project", "proyek", "coding",
        "debug kode", "debug aplikasi", "repository", "github", "program", "programming"
    )
    val requiresStudio = studioKeywords.any(normalized::contains)
    return if (requiresStudio) {
        WorkDestination.STUDIO to "Permintaan ini membutuhkan alur pengembangan project bertahap. NawakStudio disarankan sebagai ruang kerja utamanya."
    } else {
        WorkDestination.CHAT to "Permintaan ini cocok ditangani langsung sebagai percakapan cepat di NawakNgobrol."
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NawakApp(
    prefs: NawakUserPrefs,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onReplayOnboarding: () -> Unit
) {
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val extended = LocalNawakColors.current

    var destination by remember { mutableStateOf(Destination.HOME) }
    var settingsSubPage by remember { mutableStateOf(SettingsSubPage.ROOT) }
    var drawerSearch by remember { mutableStateOf("") }
    var draft by remember { mutableStateOf("") }
    var selectedAttachment by remember { mutableStateOf<String?>(null) }
    var sentMessages by remember { mutableStateOf(listOf<ChatTurn>()) }
    var showSavedDialog by remember { mutableStateOf(false) }

    val animDuration = if (prefs.reducedMotion) 0 else 240

    ModalNavigationDrawer(
        drawerState = drawerState,
        scrimColor = MaterialTheme.colorScheme.scrim,
        drawerContent = {
            ModalDrawerSheet(
                modifier = Modifier.widthIn(max = 312.dp),
                drawerContainerColor = extended.navigationContainer
            ) {
                Column(
                    Modifier
                        .fillMaxSize()
                        .padding(horizontal = 16.dp, vertical = 18.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        NawakMark(Modifier.size(38.dp))
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text("NawakAi", fontWeight = FontWeight.Bold, fontSize = 18.sp)
                            Text("vNext · Phase 1", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }

                    Spacer(Modifier.height(14.dp))
                    OutlinedTextField(
                        value = drawerSearch,
                        onValueChange = { drawerSearch = it },
                        modifier = Modifier.fillMaxWidth(),
                        placeholder = { Text("Cari riwayat & menu...") },
                        leadingIcon = { Icon(Icons.Default.Search, null) },
                        singleLine = true,
                        shape = RoundedCornerShape(18.dp)
                    )

                    Spacer(Modifier.height(16.dp))
                    Text("WORKSPACE", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    DrawerEntry("Beranda", Icons.Default.Home, destination == Destination.HOME, extended.navigationSelected) {
                        destination = Destination.HOME
                        scope.launch { drawerState.close() }
                    }
                    DrawerEntry("NawakNgobrol", Icons.Default.AutoAwesome, destination == Destination.CHAT, extended.navigationSelected) {
                        destination = Destination.CHAT
                        scope.launch { drawerState.close() }
                    }
                    DrawerEntry("NawakStudio", Icons.Default.FolderOpen, destination == Destination.STUDIO, extended.navigationSelected) {
                        destination = Destination.STUDIO
                        scope.launch { drawerState.close() }
                    }
                    DrawerEntry("NawakVoice", Icons.Default.GraphicEq, destination == Destination.VOICE, extended.navigationSelected) {
                        destination = Destination.VOICE
                        scope.launch { drawerState.close() }
                    }
                    DrawerEntry("Skills", Icons.Default.Apps, destination == Destination.SKILLS, extended.navigationSelected) {
                        destination = Destination.SKILLS
                        scope.launch { drawerState.close() }
                    }

                    Spacer(Modifier.height(14.dp))
                    Text("RECENT", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    listOf("Personal finance app", "Ideas for my portfolio", "Summarize a PDF")
                        .filter { it.contains(drawerSearch, true) }
                        .forEach { item ->
                            Row(
                                Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .clickable {
                                        val route = previewRoute(item)
                                        sentMessages = sentMessages + ChatTurn(item, route.first, route.second)
                                        destination = Destination.CHAT
                                        scope.launch { drawerState.close() }
                                    }
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Default.History, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(12.dp))
                                Text(item, maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodyMedium)
                            }
                        }

                    Spacer(Modifier.weight(1f))
                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    Spacer(Modifier.height(6.dp))
                    DrawerEntry("Saved files", Icons.Default.BookmarkBorder, false, extended.navigationSelected) {
                        showSavedDialog = true
                        scope.launch { drawerState.close() }
                    }
                    DrawerEntry("Settings", Icons.Default.Settings, destination == Destination.SETTINGS, extended.navigationSelected) {
                        settingsSubPage = SettingsSubPage.ROOT
                        destination = Destination.SETTINGS
                        scope.launch { drawerState.close() }
                    }

                    Row(
                        Modifier
                            .fillMaxWidth()
                            .padding(top = 10.dp, bottom = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            Icons.Default.Person,
                            null,
                            tint = MaterialTheme.colorScheme.onSecondaryContainer,
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.secondaryContainer)
                                .padding(7.dp)
                        )
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text(
                                prefs.nickname.ifBlank { "Teman Nawak" },
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text("Personal workspace · Lokal", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    ) {
        Scaffold(
            containerColor = MaterialTheme.colorScheme.background,
            topBar = {
                TopAppBar(
                    title = {
                        Column {
                            Text(
                                if (destination == Destination.SETTINGS) settingsSubPage.title else destination.label,
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (destination != Destination.SETTINGS) {
                                Text(
                                    "${prefs.palette.label} · Android 17 Workspace",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    },
                    navigationIcon = {
                        if (destination == Destination.SETTINGS && settingsSubPage != SettingsSubPage.ROOT) {
                            IconButton(onClick = { settingsSubPage = SettingsSubPage.ROOT }) {
                                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Kembali")
                            }
                        } else if (destination != Destination.HOME) {
                            IconButton(onClick = { destination = Destination.HOME }) {
                                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Kembali ke Beranda")
                            }
                        } else {
                            IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                Icon(Icons.Default.Menu, contentDescription = "Buka menu navigasi")
                            }
                        }
                    },
                    actions = {
                        if (destination == Destination.CHAT) {
                            IconButton(onClick = { sentMessages = emptyList(); draft = ""; selectedAttachment = null }) {
                                Icon(Icons.Default.Add, contentDescription = "Chat baru")
                            }
                        }
                        if (destination != Destination.HOME) {
                            IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                Icon(Icons.Default.Menu, contentDescription = "Menu")
                            }
                        }
                        if (destination != Destination.SETTINGS) {
                            IconButton(onClick = {
                                settingsSubPage = SettingsSubPage.ROOT
                                destination = Destination.SETTINGS
                            }) {
                                Icon(Icons.Default.MoreHoriz, contentDescription = "Pengaturan")
                            }
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background)
                )
            }
        ) { inner ->
            // Strictly NO bottom navigation bar on Home, Ngobrol, Studio, Voice, Skills, or Settings
            Box(
                Modifier
                    .fillMaxSize()
                    .padding(inner)
            ) {
                AnimatedContent(
                    targetState = destination,
                    transitionSpec = {
                        fadeIn(tween(animDuration)) togetherWith fadeOut(tween(animDuration))
                    },
                    label = "screen-transition"
                ) { currentDest ->
                    when (currentDest) {
                        Destination.HOME -> HomeScreen(
                            nickname = prefs.nickname,
                            paletteLabel = prefs.palette.label,
                            onNavigate = { destination = it },
                            onOpenSettingsTheme = {
                                settingsSubPage = SettingsSubPage.THEME
                                destination = Destination.SETTINGS
                            }
                        )
                        Destination.CHAT -> ChatScreen(
                            draft = draft,
                            onDraft = { draft = it },
                            selectedAttachment = selectedAttachment,
                            onSelectAttachment = { selectedAttachment = it },
                            messages = sentMessages,
                            reducedMotion = prefs.reducedMotion,
                            onSend = { prompt ->
                                val route = previewRoute(prompt)
                                sentMessages = sentMessages + ChatTurn(prompt, route.first, route.second, selectedAttachment)
                                draft = ""
                                selectedAttachment = null
                            },
                            onVoice = { destination = Destination.VOICE },
                            onOpenStudio = { destination = Destination.STUDIO }
                        )
                        Destination.STUDIO -> StudioScreen(reducedMotion = prefs.reducedMotion)
                        Destination.VOICE -> VoiceScreen(reducedMotion = prefs.reducedMotion)
                        Destination.SKILLS -> SkillsScreen(
                            onTryInChat = { skillPrompt ->
                                val route = previewRoute(skillPrompt)
                                sentMessages = sentMessages + ChatTurn(skillPrompt, route.first, route.second)
                                destination = Destination.CHAT
                            }
                        )
                        Destination.SETTINGS -> SettingsScreen(
                            prefs = prefs,
                            subPage = settingsSubPage,
                            onSubPage = { settingsSubPage = it },
                            onUpdatePrefs = onUpdatePrefs,
                            onReplayOnboarding = onReplayOnboarding
                        )
                    }
                }
            }
        }
    }

    if (showSavedDialog) {
        AlertDialog(
            onDismissRequest = { showSavedDialog = false },
            title = { Text("Saved Files (Lokal)") },
            text = { Text("Belum ada file eksternal tersimpan. Fitur arsip cloud akan tersedia setelah provider workspace dihubungkan.") },
            confirmButton = {
                TextButton(onClick = { showSavedDialog = false }) { Text("Tutup") }
            }
        )
    }
}

@Composable
private fun DrawerEntry(
    label: String,
    icon: ImageVector,
    selected: Boolean,
    selectedContainer: Color,
    onClick: () -> Unit
) {
    NavigationDrawerItem(
        label = { Text(label, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal) },
        selected = selected,
        onClick = onClick,
        icon = { Icon(icon, null) },
        colors = NavigationDrawerItemDefaults.colors(
            selectedContainerColor = selectedContainer,
            selectedIconColor = MaterialTheme.colorScheme.onPrimaryContainer,
            selectedTextColor = MaterialTheme.colorScheme.onPrimaryContainer
        ),
        modifier = Modifier.padding(vertical = 2.dp),
        shape = RoundedCornerShape(16.dp)
    )
}

@Composable
private fun HomeScreen(
    nickname: String,
    paletteLabel: String,
    onNavigate: (Destination) -> Unit,
    onOpenSettingsTheme: () -> Unit
) {
    val extended = LocalNawakColors.current
    val displayName = nickname.ifBlank { "Teman Nawak" }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 14.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            NawakMark(Modifier.size(48.dp))
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text("Halo, $displayName", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Text("Pilih fitur utama NawakAi hari ini", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            FilledTonalButton(onClick = onOpenSettingsTheme, contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)) {
                Icon(Icons.Default.Palette, null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text(paletteLabel, style = MaterialTheme.typography.labelMedium)
            }
        }

        Spacer(Modifier.height(20.dp))

        // Bento Card 1: NawakVoice (Hero card)
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(26.dp))
                .clickable { onNavigate(Destination.VOICE) },
            color = extended.bentoVoiceBg,
            shape = RoundedCornerShape(26.dp)
        ) {
            Row(
                Modifier.padding(20.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(Modifier.weight(1f)) {
                    Text(
                        "NAWAKVOICE",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = extended.bentoVoiceFg.copy(alpha = 0.78f)
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        "Bicara & arahkan\npekerjaan langsung",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = extended.bentoVoiceFg
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "Orb reaktif · Simulasi suara interaktif",
                        style = MaterialTheme.typography.bodySmall,
                        color = extended.bentoVoiceFg.copy(alpha = 0.85f)
                    )
                }
                Spacer(Modifier.width(12.dp))
                Box(
                    Modifier
                        .size(60.dp)
                        .clip(CircleShape)
                        .background(extended.bentoVoiceFg.copy(alpha = 0.14f)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Default.GraphicEq, null, tint = extended.bentoVoiceFg, modifier = Modifier.size(32.dp))
                }
            }
        }

        Spacer(Modifier.height(12.dp))

        // Bento Row: NawakNgobrol + NawakStudio
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Surface(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(24.dp))
                    .clickable { onNavigate(Destination.CHAT) },
                color = extended.bentoNgobrolBg,
                shape = RoundedCornerShape(24.dp)
            ) {
                Column(Modifier.padding(18.dp)) {
                    Icon(Icons.Default.AutoAwesome, null, tint = extended.bentoNgobrolFg, modifier = Modifier.size(26.dp))
                    Spacer(Modifier.height(16.dp))
                    Text("NawakNgobrol", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = extended.bentoNgobrolFg)
                    Spacer(Modifier.height(4.dp))
                    Text("Chat cepat, ide, tulisan & ringkasan.", style = MaterialTheme.typography.bodySmall, color = extended.bentoNgobrolFg.copy(alpha = 0.82f))
                }
            }

            Surface(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(24.dp))
                    .clickable { onNavigate(Destination.STUDIO) },
                color = extended.bentoStudioBg,
                shape = RoundedCornerShape(24.dp)
            ) {
                Column(Modifier.padding(18.dp)) {
                    Icon(Icons.Default.FolderOpen, null, tint = extended.bentoStudioFg, modifier = Modifier.size(26.dp))
                    Spacer(Modifier.height(16.dp))
                    Text("NawakStudio", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = extended.bentoStudioFg)
                    Spacer(Modifier.height(4.dp))
                    Text("Bangun Android app, web & game.", style = MaterialTheme.typography.bodySmall, color = extended.bentoStudioFg.copy(alpha = 0.82f))
                }
            }
        }

        Spacer(Modifier.height(18.dp))
        Text("Akses Cepat", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(10.dp))

        SuggestionCard(Icons.Default.Apps, "Jelajahi Skills", "Katalog kemampuan menulis, riset, desain & coding") {
            onNavigate(Destination.SKILLS)
        }
        SuggestionCard(Icons.Default.Settings, "Personalisasi & Pengaturan", "Atur palet warna, mode terang/gelap, ikon & versi") {
            onNavigate(Destination.SETTINGS)
        }

        Spacer(Modifier.height(10.dp))
        Text(
            "Navigasi tanpa bottom bar · Gunakan Drawer atau kartu Bento di atas.",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(bottom = 12.dp)
        )
    }
}

@Composable
private fun ChatScreen(
    draft: String,
    onDraft: (String) -> Unit,
    selectedAttachment: String?,
    onSelectAttachment: (String?) -> Unit,
    messages: List<ChatTurn>,
    reducedMotion: Boolean,
    onSend: (String) -> Unit,
    onVoice: () -> Unit,
    onOpenStudio: () -> Unit
) {
    val extended = LocalNawakColors.current
    val listState = rememberLazyListState()
    var showAttachMenu by remember { mutableStateOf(false) }

    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            if (reducedMotion) listState.scrollToItem(messages.lastIndex)
            else listState.animateScrollToItem(messages.lastIndex)
        }
    }

    Column(Modifier.fillMaxSize()) {
        if (messages.isEmpty()) {
            Column(
                Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 22.dp),
                horizontalAlignment = Alignment.Start
            ) {
                Spacer(Modifier.height(26.dp))
                NawakMark(Modifier.size(52.dp))
                Spacer(Modifier.height(20.dp))
                Text(
                    "Halo, ada yang bisa\nNawak bantu?",
                    style = MaterialTheme.typography.headlineMedium,
                    fontWeight = FontWeight.SemiBold,
                    lineHeight = 34.sp
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    "Mulai dari ide sederhana sampai pekerjaan yang lebih terstruktur.",
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    style = MaterialTheme.typography.bodyLarge
                )
                Spacer(Modifier.height(24.dp))
                Text("Coba mulai dari sini", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(10.dp))
                SuggestionCard(Icons.Default.Code, "Bantu saya menulis ringkasan", "Draft email, catatan rapat, atau dokumen") {
                    onSend("Bantu saya menulis ringkasan catatan rapat hari ini")
                }
                SuggestionCard(Icons.Default.Image, "Rancang konsep visual", "Ubah ide menjadi arahan desain") {
                    onSend("Buat konsep desain clean UI untuk aplikasi catatan harian")
                }
                SuggestionCard(Icons.Default.FolderOpen, "Mulai project Android di Studio", "Rencanakan aplikasi Android, website, atau game") {
                    onSend("Buat aplikasi Android catatan keuangan sederhana")
                }
            }
        } else {
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                contentPadding = PaddingValues(vertical = 16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                items(messages) { turn ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                        Column(horizontalAlignment = Alignment.End) {
                            if (turn.attachmentTag != null) {
                                Surface(
                                    color = MaterialTheme.colorScheme.secondaryContainer,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.padding(bottom = 4.dp)
                                ) {
                                    Text(
                                        turn.attachmentTag,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSecondaryContainer
                                    )
                                }
                            }
                            Text(
                                turn.prompt,
                                modifier = Modifier
                                    .widthIn(max = 310.dp)
                                    .clip(RoundedCornerShape(22.dp, 22.dp, 6.dp, 22.dp))
                                    .background(extended.chatUserBubble)
                                    .padding(horizontal = 15.dp, vertical = 12.dp),
                                color = extended.onChatUserBubble
                            )
                        }
                    }

                    Spacer(Modifier.height(8.dp))

                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                        NawakMark(Modifier.size(28.dp))
                        Spacer(Modifier.width(10.dp))
                        Column(Modifier.weight(1f)) {
                            Text("NawakAi", fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelLarge)
                            Spacer(Modifier.height(4.dp))
                            Surface(
                                color = extended.chatAssistantSurface,
                                shape = RoundedCornerShape(16.dp),
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                            ) {
                                Column(Modifier.padding(13.dp)) {
                                    Text(
                                        if (turn.destination == WorkDestination.STUDIO) "Disarankan: NawakStudio" else "Disarankan: NawakNgobrol",
                                        fontWeight = FontWeight.SemiBold,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    Spacer(Modifier.height(4.dp))
                                    Text(turn.routingReason, style = MaterialTheme.typography.bodyMedium, lineHeight = 21.sp)
                                    Text(
                                        "Pratinjau routing lokal (simulasi) · AI provider belum dihubungkan.",
                                        modifier = Modifier.padding(top = 8.dp),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (turn.destination == WorkDestination.STUDIO) {
                                        Spacer(Modifier.height(4.dp))
                                        FilledTonalButton(onClick = onOpenStudio) {
                                            Text("Buka NawakStudio")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        Surface(color = MaterialTheme.colorScheme.background, shadowElevation = 6.dp) {
            Column(
                Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .imePadding()
                    .padding(horizontal = 14.dp, vertical = 8.dp)
            ) {
                AnimatedVisibility(
                    visible = showAttachMenu,
                    enter = fadeIn(tween(if (reducedMotion) 0 else 180)) + expandVertically(),
                    exit = fadeOut(tween(if (reducedMotion) 0 else 140)) + shrinkVertically()
                ) {
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .padding(bottom = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AttachOptionChip("Foto", Icons.Default.Image) {
                            onSelectAttachment("Lampiran: Foto (Simulasi)")
                            showAttachMenu = false
                        }
                        AttachOptionChip("Dokumen", Icons.Default.Description) {
                            onSelectAttachment("Lampiran: Dokumen (Simulasi)")
                            showAttachMenu = false
                        }
                        AttachOptionChip("Studio", Icons.Default.FolderOpen) {
                            onSelectAttachment("Lampiran: Brief Studio")
                            showAttachMenu = false
                        }
                    }
                }

                if (selectedAttachment != null) {
                    Row(
                        Modifier
                            .padding(bottom = 6.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(MaterialTheme.colorScheme.secondaryContainer)
                            .padding(horizontal = 10.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(selectedAttachment, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSecondaryContainer)
                        Spacer(Modifier.width(6.dp))
                        Icon(
                            Icons.Default.Close,
                            contentDescription = "Hapus lampiran",
                            modifier = Modifier
                                .size(15.dp)
                                .clickable { onSelectAttachment(null) },
                            tint = MaterialTheme.colorScheme.onSecondaryContainer
                        )
                    }
                }

                Surface(
                    shape = RoundedCornerShape(28.dp),
                    color = extended.composerSurface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .padding(start = 6.dp, end = 6.dp, top = 4.dp, bottom = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        IconButton(onClick = { showAttachMenu = !showAttachMenu }) {
                            Icon(
                                if (showAttachMenu) Icons.Default.Close else Icons.Default.AttachFile,
                                contentDescription = "Menu lampiran",
                                tint = MaterialTheme.colorScheme.primary
                            )
                        }
                        BasicTextField(
                            value = draft,
                            onValueChange = onDraft,
                            modifier = Modifier
                                .weight(1f)
                                .padding(horizontal = 6.dp, vertical = 10.dp),
                            maxLines = 4,
                            cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                            textStyle = MaterialTheme.typography.bodyLarge.copy(color = MaterialTheme.colorScheme.onSurface),
                            decorationBox = { innerTextField ->
                                Box {
                                    if (draft.isEmpty()) Text("Tanyakan apa saja...", color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    innerTextField()
                                }
                            }
                        )
                        IconButton(onClick = onVoice) {
                            Icon(Icons.Default.Mic, contentDescription = "NawakVoice", tint = MaterialTheme.colorScheme.primary)
                        }
                        IconButton(
                            onClick = { if (draft.isNotBlank()) onSend(draft.trim()) },
                            enabled = draft.isNotBlank()
                        ) {
                            Icon(
                                Icons.AutoMirrored.Filled.Send,
                                contentDescription = "Kirim",
                                tint = if (draft.isNotBlank()) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.4f)
                            )
                        }
                    }
                }
                Text(
                    "Simulasi percakapan lokal · Periksa kembali hasil penting.",
                    modifier = Modifier
                        .align(Alignment.CenterHorizontally)
                        .padding(top = 6.dp),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun AttachOptionChip(label: String, icon: ImageVector, onClick: () -> Unit) {
    Surface(
        modifier = Modifier
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick),
        color = MaterialTheme.colorScheme.primaryContainer,
        shape = RoundedCornerShape(16.dp)
    ) {
        Row(Modifier.padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onPrimaryContainer)
        }
    }
}

@Composable
private fun SuggestionCard(icon: ImageVector, title: String, subtitle: String, onClick: () -> Unit = {}) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(bottom = 9.dp)
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
    ) {
        Row(Modifier.padding(15.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(23.dp))
            Spacer(Modifier.width(13.dp))
            Column(Modifier.weight(1f)) {
                Text(title, fontWeight = FontWeight.Medium)
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun StudioScreen(reducedMotion: Boolean) {
    val extended = LocalNawakColors.current
    var projects by remember {
        mutableStateOf(
            listOf(
                StudioProjectItem("p1", "NawakNotes", "Android App", "Aplikasi catatan harian berbasis Material 3 & penyimpanan lokal.", "Draft Brief"),
                StudioProjectItem("p2", "FinTrack Mini", "Website", "Dasbor arus kas ringan dengan grafik pengeluaran bulanan.", "Ready Preview")
            )
        )
    }
    var selectedProject by remember { mutableStateOf(projects.first()) }
    var activeTab by remember { mutableStateOf(StudioInnerTab.BRIEF) }
    var showCreateDialog by remember { mutableStateOf(false) }
    var newTitle by remember { mutableStateOf("") }
    var newCategory by remember { mutableStateOf("Android App") }
    var simBuildCount by remember { mutableIntStateOf(0) }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp)
    ) {
        Text("Wujudkan ide\njadi sesuatu.", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold)
        Text("Workspace untuk merancang project Android, website, atau game.", modifier = Modifier.padding(top = 6.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)

        Spacer(Modifier.height(16.dp))
        Button(
            onClick = { showCreateDialog = true },
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp),
            shape = RoundedCornerShape(18.dp)
        ) {
            Icon(Icons.Default.Add, null)
            Spacer(Modifier.width(8.dp))
            Text("Buat Project Baru")
        }

        Spacer(Modifier.height(16.dp))
        Text("Project Aktif", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            projects.forEach { proj ->
                val isSelected = selectedProject.id == proj.id
                Surface(
                    modifier = Modifier
                        .clip(RoundedCornerShape(14.dp))
                        .clickable { selectedProject = proj },
                    color = if (isSelected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column(Modifier.padding(horizontal = 13.dp, vertical = 10.dp)) {
                        Text(proj.title, fontWeight = FontWeight.SemiBold, color = if (isSelected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface)
                        Text(proj.category, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
            StudioInnerTab.entries.forEach { tab ->
                val active = activeTab == tab
                Surface(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(12.dp))
                        .clickable { activeTab = tab },
                    color = if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Box(Modifier.padding(vertical = 9.dp), contentAlignment = Alignment.Center) {
                        Text(
                            tab.label,
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold,
                            color = if (active) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }

        Spacer(Modifier.height(12.dp))
        Surface(
            color = MaterialTheme.colorScheme.surfaceContainerLow,
            shape = RoundedCornerShape(20.dp),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
        ) {
            AnimatedContent(
                targetState = activeTab to selectedProject.id,
                transitionSpec = { fadeIn(tween(if (reducedMotion) 0 else 180)) togetherWith fadeOut(tween(if (reducedMotion) 0 else 120)) },
                label = "studio-tab"
            ) { (tab, _) ->
                Column(Modifier.padding(16.dp)) {
                    when (tab) {
                        StudioInnerTab.FILES -> {
                            Text("Struktur File (${selectedProject.title})", fontWeight = FontWeight.SemiBold)
                            Spacer(Modifier.height(8.dp))
                            listOf("MainActivity.kt", "Theme.kt", "AppViewModel.kt", "AndroidManifest.xml").forEach { f ->
                                Row(Modifier.padding(vertical = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Default.Code, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(8.dp))
                                    Text(f, style = MaterialTheme.typography.bodyMedium)
                                }
                            }
                        }
                        StudioInnerTab.BRIEF -> {
                            Text("Brief & Rencana", fontWeight = FontWeight.SemiBold)
                            Spacer(Modifier.height(6.dp))
                            Text(selectedProject.summary, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(10.dp))
                            Text("Milestone 1: Setup palet & struktur UI • Simulasi", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        }
                        StudioInnerTab.PREVIEW -> {
                            Text("Demo Build Preview", fontWeight = FontWeight.SemiBold)
                            Spacer(Modifier.height(6.dp))
                            Text("Simulasi pratinjau berjalan #${simBuildCount + 1} untuk ${selectedProject.title}.", style = MaterialTheme.typography.bodyMedium)
                            Spacer(Modifier.height(10.dp))
                            FilledTonalButton(onClick = { simBuildCount++ }) {
                                Icon(Icons.Default.PlayArrow, null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Jalankan Simulasi Build")
                            }
                            Spacer(Modifier.height(6.dp))
                            Text(
                                "Demo build — bukan kompilasi APK/AAB asli di perangkat.",
                                style = MaterialTheme.typography.labelSmall,
                                color = extended.warning
                            )
                        }
                        StudioInnerTab.ACTIVITY -> {
                            Text("Aktivitas Terbaru", fontWeight = FontWeight.SemiBold)
                            Spacer(Modifier.height(6.dp))
                            Text("• Brief ${selectedProject.title} diperbarui (simulasi lokal)", style = MaterialTheme.typography.bodySmall)
                            if (simBuildCount > 0) {
                                Text("• Demo build dijalankan ${simBuildCount}x", style = MaterialTheme.typography.bodySmall, color = extended.success)
                            }
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(14.dp))
        Text(
            "Studio Phase 1 UI Prototype · Build engine jarak jauh belum dihubungkan.",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }

    if (showCreateDialog) {
        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("Project Studio Baru") },
            text = {
                Column {
                    OutlinedTextField(
                        value = newTitle,
                        onValueChange = { newTitle = it },
                        label = { Text("Nama project") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("Android App", "Website", "Game").forEach { cat ->
                            val picked = newCategory == cat
                            Surface(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(10.dp))
                                    .clickable { newCategory = cat },
                                color = if (picked) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow
                            ) {
                                Text(cat, modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp), style = MaterialTheme.typography.labelMedium)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        if (newTitle.isNotBlank()) {
                            val item = StudioProjectItem(
                                id = "p${projects.size + 1}",
                                title = newTitle.trim(),
                                category = newCategory,
                                summary = "Workspace simulasi $newCategory dibuat dari NawakStudio.",
                                status = "Draft"
                            )
                            projects = projects + item
                            selectedProject = item
                            newTitle = ""
                            showCreateDialog = false
                        }
                    }
                ) { Text("Buat") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Batal") }
            }
        )
    }
}

@Composable
private fun VoiceScreen(reducedMotion: Boolean) {
    var voiceState by remember { mutableStateOf(VoiceSessionState.IDLE) }
    var transcript by remember { mutableStateOf("Ketuk tombol di bawah untuk menguji interaksi NawakVoice.") }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 18.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text("NawakVoice", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
        Text(
            "Teman bicara sekaligus pusat kendali workspace.",
            modifier = Modifier.padding(top = 4.dp),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center
        )

        Spacer(Modifier.height(28.dp))
        VoiceOrb(
            state = voiceState,
            reducedMotion = reducedMotion,
            modifier = Modifier
                .size(228.dp)
                .clickable {
                    voiceState = when (voiceState) {
                        VoiceSessionState.IDLE -> VoiceSessionState.LISTENING
                        VoiceSessionState.LISTENING -> VoiceSessionState.SPEAKING
                        VoiceSessionState.SPEAKING -> VoiceSessionState.PAUSED
                        VoiceSessionState.PAUSED -> VoiceSessionState.IDLE
                    }
                    transcript = when (voiceState) {
                        VoiceSessionState.LISTENING -> "“Buatkan rencana fitur aplikasi Android minggu ini...”"
                        VoiceSessionState.SPEAKING -> "“Siap! Nawak akan menyiapkan ringkasan milestone di Studio.”"
                        VoiceSessionState.PAUSED -> "Sesi suara dijeda."
                        VoiceSessionState.IDLE -> "Ketuk tombol di bawah untuk menguji interaksi NawakVoice."
                    }
                }
        )

        Spacer(Modifier.height(24.dp))
        Text(voiceState.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(6.dp))
        Text(
            transcript,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            style = MaterialTheme.typography.bodyMedium,
            textAlign = TextAlign.Center
        )

        Spacer(Modifier.height(22.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
            FilledIconButton(
                onClick = {
                    voiceState = if (voiceState == VoiceSessionState.LISTENING) VoiceSessionState.SPEAKING else VoiceSessionState.LISTENING
                    transcript = if (voiceState == VoiceSessionState.LISTENING) {
                        "Mendengarkan input suara simulasi..."
                    } else {
                        "NawakVoice merespons dengan nada tenang sesuai palet aktif."
                    }
                },
                modifier = Modifier.size(66.dp),
                shape = CircleShape,
                colors = IconButtonDefaults.filledIconButtonColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary
                )
            ) {
                Icon(
                    if (voiceState == VoiceSessionState.LISTENING) Icons.Default.Pause else Icons.Default.Mic,
                    contentDescription = "Mulai atau jeda NawakVoice",
                    modifier = Modifier.size(30.dp)
                )
            }

            if (voiceState != VoiceSessionState.IDLE) {
                OutlinedButton(
                    onClick = {
                        voiceState = VoiceSessionState.IDLE
                        transcript = "Ketuk tombol di bawah untuk menguji interaksi NawakVoice."
                    },
                    shape = RoundedCornerShape(18.dp)
                ) {
                    Icon(Icons.Default.Refresh, null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Reset")
                }
            }
        }

        Spacer(Modifier.height(18.dp))
        Text(
            "Simulasi interaktif · Audio & Speech-to-Text native belum dihubungkan.",
            modifier = Modifier.padding(top = 6.dp),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center
        )
    }
}

@Composable
private fun VoiceOrb(
    state: VoiceSessionState,
    reducedMotion: Boolean,
    modifier: Modifier = Modifier
) {
    val extended = LocalNawakColors.current
    val transition = rememberInfiniteTransition(label = "voice-orb")
    val pulse by transition.animateFloat(
        initialValue = 0.94f,
        targetValue = when (state) {
            VoiceSessionState.LISTENING -> 1.09f
            VoiceSessionState.SPEAKING -> 1.06f
            else -> 1.01f
        },
        animationSpec = infiniteRepeatable(
            tween(
                durationMillis = if (reducedMotion) 4000 else if (state == VoiceSessionState.LISTENING) 1100 else 2200,
                easing = FastOutSlowInEasing
            ),
            RepeatMode.Reverse
        ),
        label = "pulse"
    )

    val animatedBase by animateColorAsState(extended.voiceOrbBase, tween(300), label = "orb-base")
    val animatedHighlight by animateColorAsState(extended.voiceOrbHighlight, tween(300), label = "orb-hi")
    val animatedRibbon by animateColorAsState(extended.voiceOrbRibbon, tween(300), label = "orb-rib")

    Canvas(modifier) {
        val center = Offset(size.width / 2, size.height / 2)
        val scale = if (reducedMotion) 1f else pulse
        val radius = size.minDimension * 0.35f * scale

        drawCircle(
            color = extended.voiceOrbGlow,
            radius = radius * 1.55f,
            center = center
        )
        drawCircle(
            brush = Brush.radialGradient(
                listOf(animatedHighlight, animatedBase, animatedRibbon, Color.Transparent),
                center = center,
                radius = radius * 1.32f
            ),
            radius = radius,
            center = center
        )
        drawCircle(
            brush = Brush.radialGradient(
                listOf(animatedRibbon.copy(alpha = 0.85f), animatedBase.copy(alpha = 0.92f)),
                center = center + Offset(radius * 0.16f, radius * 0.16f),
                radius = radius * 0.88f
            ),
            radius = radius * 0.66f,
            center = center
        )
        drawCircle(
            color = animatedHighlight.copy(alpha = 0.32f),
            radius = size.minDimension * 0.46f,
            center = center,
            style = Stroke(width = 1.5.dp.toPx())
        )
    }
}

@Composable
private fun SkillsScreen(onTryInChat: (String) -> Unit) {
    val groups = remember {
        listOf(
            "Everyday" to listOf(
                "Writing assistant" to "Draft email, ringkas dokumen, dan susun ide rapi.",
                "PDF & documents" to "Buat dan rapikan struktur dokumen kerja.",
                "Research" to "Kumpulkan poin penting dan ringkasan terstruktur.",
                "Translator" to "Terjemahkan teks dengan menjaga konteks."
            ),
            "Creative" to listOf(
                "Image creator" to "Ubah prompt menjadi arahan visual.",
                "Presentation maker" to "Susun outline presentasi yang jernih."
            ),
            "Developer" to listOf(
                "Android app builder" to "Rancang, bangun, dan uji UI Android Compose.",
                "Website builder" to "Bangun antarmuka website modern & responsif.",
                "Debug & QA" to "Periksa kode, tata letak, dan konsistensi komponen."
            )
        )
    }
    var search by remember { mutableStateOf("") }
    var activeSkill by remember { mutableStateOf<Pair<String, String>?>(null) }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp)
    ) {
        Text("Skills that get work done", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold)
        Text("Kemampuan siap pakai untuk NawakNgobrol dan NawakStudio.", modifier = Modifier.padding(top = 6.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(16.dp))
        OutlinedTextField(
            value = search,
            onValueChange = { search = it },
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Cari skill...") },
            leadingIcon = { Icon(Icons.Default.Search, null) },
            singleLine = true,
            shape = RoundedCornerShape(18.dp)
        )

        groups.forEach { (group, skills) ->
            val visible = skills.filter { (name, desc) -> name.contains(search, true) || desc.contains(search, true) }
            if (visible.isNotEmpty()) {
                Text(group, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(top = 20.dp, bottom = 10.dp))
                visible.forEach { (name, desc) ->
                    Surface(
                        Modifier
                            .fillMaxWidth()
                            .padding(bottom = 9.dp)
                            .clip(RoundedCornerShape(18.dp))
                            .clickable { activeSkill = name to desc },
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        shape = RoundedCornerShape(18.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Row(Modifier.padding(15.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                Modifier
                                    .size(42.dp)
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(MaterialTheme.colorScheme.secondaryContainer),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Default.AutoAwesome, null, tint = MaterialTheme.colorScheme.onSecondaryContainer)
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text(name, fontWeight = FontWeight.SemiBold)
                                Text(desc, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
        Text(
            "Eksekusi skill masih berupa simulasi UI lokal di Phase 1.",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 12.dp)
        )
    }

    activeSkill?.let { (name, desc) ->
        AlertDialog(
            onDismissRequest = { activeSkill = null },
            title = { Text(name) },
            text = {
                Column {
                    Text(desc)
                    Spacer(Modifier.height(10.dp))
                    Text(
                        "Catatan: Eksekusi langsung skill masih simulasi pratinjau lokal.",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        val prompt = "Gunakan skill $name untuk membantu tugas ini"
                        activeSkill = null
                        onTryInChat(prompt)
                    }
                ) { Text("Coba di Ngobrol") }
            },
            dismissButton = {
                TextButton(onClick = { activeSkill = null }) { Text("Tutup") }
            }
        )
    }
}

@Composable
private fun SettingsScreen(
    prefs: NawakUserPrefs,
    subPage: SettingsSubPage,
    onSubPage: (SettingsSubPage) -> Unit,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onReplayOnboarding: () -> Unit
) {
    var showUpdateDialog by remember { mutableStateOf(false) }

    when (subPage) {
        SettingsSubPage.ROOT -> {
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp)
            ) {
                Text("Atur pengalaman NawakAi sesuai kebutuhanmu.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(16.dp))

                Text("PERSONALISASI", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(20.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column {
                        SettingsActionRow("Personalisasi & Tema", "${prefs.themeMode.label} · ${prefs.palette.label}", Icons.Default.Palette) {
                            onSubPage(SettingsSubPage.THEME)
                        }
                        HorizontalDivider(Modifier.padding(start = 52.dp), color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow("Ikon Aplikasi", prefs.iconVariant, Icons.Default.Apps) {
                            onSubPage(SettingsSubPage.ICON)
                        }
                        HorizontalDivider(Modifier.padding(start = 52.dp), color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow("Bahasa & Wilayah", if (prefs.language == "id") "Bahasa Indonesia" else "English", Icons.Default.Language) {
                            onSubPage(SettingsSubPage.LANGUAGE)
                        }
                    }
                }

                Spacer(Modifier.height(18.dp))
                Text("AKSESIBILITAS & ONBOARDING", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(20.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column {
                        Row(Modifier.padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("Kurangi animasi (Reduced Motion)", fontWeight = FontWeight.Medium)
                                Text("Meminimalkan transisi & pulsa orb", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Switch(checked = prefs.reducedMotion, onCheckedChange = { onUpdatePrefs(prefs.copy(reducedMotion = it)) })
                        }
                        HorizontalDivider(Modifier.padding(start = 16.dp), color = MaterialTheme.colorScheme.outlineVariant)
                        Row(Modifier.padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("Memory personal lokal", fontWeight = FontWeight.Medium)
                                Text("Simpan preferensi nama & gaya di perangkat", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Switch(checked = prefs.memoryEnabled, onCheckedChange = { onUpdatePrefs(prefs.copy(memoryEnabled = it)) })
                        }
                        HorizontalDivider(Modifier.padding(start = 16.dp), color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow("Putar ulang Onboarding", "Tampilkan pengenalan & pilihan tema awal", Icons.Default.Refresh) {
                            onReplayOnboarding()
                        }
                    }
                }

                Spacer(Modifier.height(18.dp))
                Text("VERSI & UPDATER", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(20.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            NawakMark(Modifier.size(42.dp))
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text("NawakAi vNext · Phase 1", fontWeight = FontWeight.Bold)
                                Text("Versi 0.1.0-phase1 · Simulasi Pembaruan", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilledTonalButton(onClick = { showUpdateDialog = true }, modifier = Modifier.weight(1f)) {
                                Icon(Icons.Default.Update, null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Periksa Update")
                            }
                            OutlinedButton(onClick = { onSubPage(SettingsSubPage.ABOUT) }) {
                                Icon(Icons.Default.Info, null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Tentang")
                            }
                        }
                    }
                }
                Spacer(Modifier.height(20.dp))
            }
        }

        SettingsSubPage.THEME -> {
            val extended = LocalNawakColors.current
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp)
            ) {
                Text("Mode Terang & Gelap", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    NawakThemeMode.entries.forEach { mode ->
                        val active = prefs.themeMode == mode
                        Surface(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(16.dp))
                                .clickable { onUpdatePrefs(prefs.copy(themeMode = mode)) },
                            shape = RoundedCornerShape(16.dp),
                            color = if (active) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(if (active) 1.5.dp else 1.dp, if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                        ) {
                            Column(Modifier.padding(vertical = 12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                Icon(
                                    when (mode) {
                                        NawakThemeMode.LIGHT -> Icons.Default.LightMode
                                        NawakThemeMode.DARK -> Icons.Default.DarkMode
                                        NawakThemeMode.SYSTEM -> Icons.Default.Tune
                                    },
                                    null,
                                    tint = if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(mode.label, style = MaterialTheme.typography.labelLarge, fontWeight = if (active) FontWeight.Bold else FontWeight.Medium)
                            }
                        }
                    }
                }

                Spacer(Modifier.height(18.dp))
                Text("5 Palet Warna Resmi", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(8.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    NawakPalette.entries.forEach { palette ->
                        val selected = prefs.palette == palette && !prefs.dynamicColor
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(18.dp))
                                .clickable { onUpdatePrefs(prefs.copy(palette = palette, dynamicColor = false)) },
                            shape = RoundedCornerShape(18.dp),
                            color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(if (selected) 1.5.dp else 1.dp, if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                        ) {
                            Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                                Row(horizontalArrangement = Arrangement.spacedBy((-6).dp)) {
                                    palette.swatchColors.take(4).forEach { color ->
                                        Box(Modifier.size(22.dp).clip(CircleShape).background(color))
                                    }
                                }
                                Spacer(Modifier.width(12.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(palette.label, fontWeight = FontWeight.SemiBold)
                                    Text(palette.subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                if (selected) Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                            }
                        }
                    }
                }

                Spacer(Modifier.height(16.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(18.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Android Dynamic Color (Material You)", fontWeight = FontWeight.SemiBold)
                            Text(
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S)
                                    "Aktifkan untuk mengambil warna wallpaper Android 12+ (menimpa palet manual)."
                                else
                                    "Tersedia mulai Android 12 (API 31+).",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(
                            checked = prefs.dynamicColor,
                            enabled = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S,
                            onCheckedChange = { onUpdatePrefs(prefs.copy(dynamicColor = it)) }
                        )
                    }
                }

                Spacer(Modifier.height(18.dp))
                Text("Pratinjau Komponen Langsung", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(8.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    shape = RoundedCornerShape(22.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                            Text(
                                "Buatkan tema Material 3 yang bersih!",
                                modifier = Modifier
                                    .clip(RoundedCornerShape(18.dp, 18.dp, 6.dp, 18.dp))
                                    .background(extended.chatUserBubble)
                                    .padding(horizontal = 14.dp, vertical = 9.dp),
                                color = extended.onChatUserBubble,
                                style = MaterialTheme.typography.bodySmall
                            )
                        }
                        Surface(
                            color = extended.chatAssistantSurface,
                            shape = RoundedCornerShape(16.dp),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                        ) {
                            Text(
                                "Palet ${prefs.palette.label} aktif pada latar, kartu, tombol, bubble chat & orb suara.",
                                modifier = Modifier.padding(12.dp),
                                style = MaterialTheme.typography.bodySmall
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = {}, modifier = Modifier.weight(1f), shape = RoundedCornerShape(14.dp)) {
                                Text("Tombol Utama")
                            }
                            FilledTonalButton(onClick = {}, shape = RoundedCornerShape(14.dp)) {
                                Text("Chip Aktif")
                            }
                        }
                    }
                }
                Spacer(Modifier.height(20.dp))
            }
        }

        SettingsSubPage.ICON -> {
            val variants = listOf("Default Master", "Sky Mist", "Slate Obsidian", "Twilight Orchid", "Elan Burgundy", "Fae Opal Glass")
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp)
            ) {
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(22.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        NawakMark(Modifier.size(64.dp))
                        Spacer(Modifier.width(14.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Ikon Terpasang: ${prefs.iconVariant}", fontWeight = FontWeight.Bold)
                            Text(
                                "Launcher APK memakai 00_Default_Master_Icon resmi pada res/mipmap-*. Pergantian ikon launcher sistem memerlukan activity-alias pada build rilis.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
                Spacer(Modifier.height(16.dp))
                Text("Pratinjau Varian Ikon", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(8.dp))
                variants.forEach { variant ->
                    val picked = prefs.iconVariant == variant
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 8.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .clickable { onUpdatePrefs(prefs.copy(iconVariant = variant)) },
                        shape = RoundedCornerShape(16.dp),
                        color = if (picked) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, if (picked) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            NawakMark(Modifier.size(40.dp))
                            Spacer(Modifier.width(12.dp))
                            Text(variant, modifier = Modifier.weight(1f), fontWeight = FontWeight.Medium)
                            if (picked) Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }

        SettingsSubPage.LANGUAGE -> {
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp)
            ) {
                OutlinedTextField(
                    value = prefs.nickname,
                    onValueChange = { onUpdatePrefs(prefs.copy(nickname = it)) },
                    label = { Text("Nama panggilan") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp)
                )
                Spacer(Modifier.height(18.dp))
                Text("Bahasa Antarmuka", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(8.dp))
                listOf("id" to "Bahasa Indonesia", "en" to "English").forEach { (code, name) ->
                    val picked = prefs.language == code
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 8.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .clickable { onUpdatePrefs(prefs.copy(language = code)) },
                        shape = RoundedCornerShape(16.dp),
                        color = if (picked) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, if (picked) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(name, modifier = Modifier.weight(1f), fontWeight = FontWeight.Medium)
                            if (picked) Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }

        SettingsSubPage.ABOUT -> {
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp)
            ) {
                NawakMark(Modifier.size(64.dp))
                Spacer(Modifier.height(14.dp))
                Text("NawakAi vNext", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Text("Phase 1 UX Refinement · Build 0.1.0", color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(16.dp))
                Text(
                    "Seluruh alur AI (Ngobrol, Studio demo build, NawakVoice visualizer/preview, dan Updater) pada Phase 1 bersifat simulasi lokal sambil mempersiapkan fondasi arsitektur Android 17 & React Preview.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }

    if (showUpdateDialog) {
        AlertDialog(
            onDismissRequest = { showUpdateDialog = false },
            title = { Text("Pembaruan Aplikasi (Simulasi)") },
            text = { Text("Kamu sudah berada di build Phase 1 UX Refinement (0.1.0). Pemeriksaan update ini merupakan simulasi lokal tanpa koneksi ke server OTA.") },
            confirmButton = {
                TextButton(onClick = { showUpdateDialog = false }) { Text("Mengerti") }
            }
        )
    }
}

@Composable
private fun SettingsActionRow(
    title: String,
    subtitle: String,
    icon: ImageVector,
    onClick: () -> Unit
) {
    Row(
        Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(22.dp))
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun NawakMark(modifier: Modifier = Modifier) {
    Image(
        painter = painterResource(id = R.drawable.ic_nawak_launcher),
        contentDescription = "NawakAi",
        modifier = modifier.clip(RoundedCornerShape(14.dp)),
        contentScale = ContentScale.Crop
    )
}
