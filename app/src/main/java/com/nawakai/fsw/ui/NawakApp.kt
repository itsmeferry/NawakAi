package com.nawakai.fsw.ui

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.Archive
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

private enum class WorkDestination { CHAT, STUDIO }

private data class ChatTurn(
    val prompt: String,
    val destination: WorkDestination,
    val routingReason: String
)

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
        WorkDestination.STUDIO to "Permintaan ini tampaknya membutuhkan proses pengembangan, workspace project, atau pekerjaan teknis bertahap. NawakStudio menjadi jalur yang disarankan."
    } else {
        WorkDestination.CHAT to "Permintaan ini tampaknya dapat ditangani sebagai pekerjaan ringan di ruang percakapan NawakNgobrol."
    }
}

private enum class Destination(val label: String) {
    CHAT("Ngobrol"), STUDIO("Studio"), VOICE("Voice"), SKILLS("Skills"), SETTINGS("Settings")
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NawakApp() {
    var destination by remember { mutableStateOf(Destination.CHAT) }
    var drawerSearch by remember { mutableStateOf("") }
    var draft by remember { mutableStateOf("") }
    var sentMessages by remember { mutableStateOf(listOf<ChatTurn>()) }
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val appContext = LocalContext.current
    val onboardingPrefs = remember { appContext.getSharedPreferences("nawakai_onboarding", android.content.Context.MODE_PRIVATE) }
    var onboardingComplete by remember { mutableStateOf(onboardingPrefs.getBoolean("complete", false)) }

    if (!onboardingComplete) {
        OnboardingScreen(onFinish = { onboardingPrefs.edit().putBoolean("complete", true).apply(); onboardingComplete = true })
        return
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                modifier = Modifier.widthIn(max = 340.dp),
                drawerContainerColor = MaterialTheme.colorScheme.surface
            ) {
                Column(Modifier.fillMaxHeight().padding(horizontal = 16.dp)) {
                    Row(
                        Modifier.fillMaxWidth().padding(top = 24.dp, bottom = 20.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        NawakMark(Modifier.size(42.dp))
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text("NawakAi", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Text("Your AI workspace", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    FilledTonalButton(
                        onClick = { destination = Destination.CHAT; scope.launch { drawerState.close() } },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(18.dp)
                    ) {
                        Icon(Icons.Default.Add, null)
                        Spacer(Modifier.width(8.dp))
                        Text("New chat")
                    }
                    Spacer(Modifier.height(12.dp))
                    OutlinedTextField(
                        value = drawerSearch,
                        onValueChange = { drawerSearch = it },
                        modifier = Modifier.fillMaxWidth(),
                        placeholder = { Text("Search") },
                        leadingIcon = { Icon(Icons.Default.Search, null) },
                        singleLine = true,
                        shape = RoundedCornerShape(18.dp)
                    )
                    Spacer(Modifier.height(18.dp))
                    Text("WORKSPACE", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.Bold)
                    DrawerEntry("NawakNgobrol", Icons.Default.Home, destination == Destination.CHAT) { destination = Destination.CHAT; scope.launch { drawerState.close() } }
                    DrawerEntry("NawakStudio", Icons.Default.FolderOpen, destination == Destination.STUDIO) { destination = Destination.STUDIO; scope.launch { drawerState.close() } }
                    DrawerEntry("NawakVoice", Icons.Default.GraphicEq, destination == Destination.VOICE) { destination = Destination.VOICE; scope.launch { drawerState.close() } }
                    DrawerEntry("Skills", Icons.Default.Apps, destination == Destination.SKILLS) { destination = Destination.SKILLS; scope.launch { drawerState.close() } }
                    DrawerEntry("Projects", Icons.Default.Build, false) { destination = Destination.STUDIO; scope.launch { drawerState.close() } }
                    Spacer(Modifier.height(16.dp))
                    Text("RECENT", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.Bold)
                    listOf("Personal finance app", "Ideas for my portfolio", "Summarize a PDF").filter { it.contains(drawerSearch, true) }.forEach {
                        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable { destination = Destination.CHAT; scope.launch { drawerState.close() } }.padding(horizontal = 12.dp, vertical = 11.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.History, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(12.dp))
                            Text(it, maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                    Spacer(Modifier.weight(1f))
                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    DrawerEntry("Saved files", Icons.Default.BookmarkBorder, false) { scope.launch { drawerState.close() } }
                    DrawerEntry("Settings", Icons.Default.Settings, destination == Destination.SETTINGS) { destination = Destination.SETTINGS; scope.launch { drawerState.close() } }
                    Row(Modifier.fillMaxWidth().padding(vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Person, null, modifier = Modifier.size(34.dp).clip(CircleShape).background(MaterialTheme.colorScheme.secondaryContainer).padding(7.dp))
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text("Your account", fontWeight = FontWeight.SemiBold)
                            Text("Personal workspace", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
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
                            Text(when(destination) {
                                Destination.CHAT -> "NawakNgobrol"
                                Destination.STUDIO -> "NawakStudio"
                                Destination.VOICE -> "NawakVoice"
                                Destination.SKILLS -> "Skills"
                                Destination.SETTINGS -> "Settings"
                            }, fontWeight = FontWeight.SemiBold)
                            if (destination != Destination.SETTINGS) Text("Personal AI workspace", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    },
                    navigationIcon = {
                        IconButton(onClick = { scope.launch { drawerState.open() } }) { Icon(Icons.Default.Menu, contentDescription = "Open navigation") }
                    },
                    actions = {
                        if (destination == Destination.CHAT) IconButton(onClick = { sentMessages = emptyList(); draft = "" }) { Icon(Icons.Default.Add, contentDescription = "New chat") }
                        IconButton(onClick = { destination = Destination.SETTINGS }) { Icon(Icons.Default.MoreHoriz, contentDescription = "More") }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background)
                )
            },
            bottomBar = {
                NavigationBar(containerColor = MaterialTheme.colorScheme.surface, tonalElevation = 2.dp) {
                    NavigationBarItem(selected = destination == Destination.CHAT, onClick = { destination = Destination.CHAT }, icon = { Icon(Icons.Default.Home, null) }, label = { Text("Ngobrol") })
                    NavigationBarItem(selected = destination == Destination.STUDIO, onClick = { destination = Destination.STUDIO }, icon = { Icon(Icons.Default.FolderOpen, null) }, label = { Text("Studio") })
                    NavigationBarItem(selected = destination == Destination.VOICE, onClick = { destination = Destination.VOICE }, icon = { Icon(Icons.Default.GraphicEq, null) }, label = { Text("Voice") })
                }
            }
        ) { inner ->
            Box(Modifier.fillMaxSize().padding(inner)) {
                when(destination) {
                    Destination.CHAT -> ChatScreen(draft, { draft = it }, sentMessages, { prompt ->
                        val route = previewRoute(prompt)
                        sentMessages = sentMessages + ChatTurn(prompt, route.first, route.second)
                        draft = ""
                    }, { destination = Destination.VOICE }, { destination = Destination.STUDIO })
                    Destination.STUDIO -> StudioScreen()
                    Destination.VOICE -> VoiceScreen()
                    Destination.SKILLS -> SkillsScreen()
                    Destination.SETTINGS -> SettingsScreen()
                }
            }
        }
    }
}

@Composable
private fun DrawerEntry(label: String, icon: androidx.compose.ui.graphics.vector.ImageVector, selected: Boolean, onClick: () -> Unit) {
    NavigationDrawerItem(
        label = { Text(label) },
        selected = selected,
        onClick = onClick,
        icon = { Icon(icon, null) },
        modifier = Modifier.padding(vertical = 2.dp),
        shape = RoundedCornerShape(16.dp)
    )
}

@Composable
private fun ChatScreen(
    draft: String,
    onDraft: (String) -> Unit,
    messages: List<ChatTurn>,
    onSend: (String) -> Unit,
    onVoice: () -> Unit,
    onOpenStudio: () -> Unit
) {
    Column(Modifier.fillMaxSize()) {
        if (messages.isEmpty()) {
            Column(
                Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 22.dp),
                horizontalAlignment = Alignment.Start
            ) {
                Spacer(Modifier.height(34.dp))
                NawakMark(Modifier.size(54.dp))
                Spacer(Modifier.height(22.dp))
                Text("Halo, ada yang bisa\nNawak bantu?", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold, lineHeight = 34.sp)
                Spacer(Modifier.height(8.dp))
                Text("Mulai dari ide sederhana sampai pekerjaan yang lebih besar.", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyLarge)
                Spacer(Modifier.height(28.dp))
                Text("Coba mulai dari sini", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(12.dp))
                SuggestionCard(Icons.Default.Code, "Bantu saya menulis sesuatu", "Draft, ringkas, atau rapikan ide")
                SuggestionCard(Icons.Default.Apps, "Buat gambar baru", "Ubah ide menjadi visual")
                SuggestionCard(Icons.Default.FolderOpen, "Mulai project di Studio", "Bangun aplikasi, website, atau game", onClick = onOpenStudio)
            }
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
                contentPadding = PaddingValues(vertical = 18.dp),
                verticalArrangement = Arrangement.spacedBy(18.dp)
            ) {
                items(messages) { turn ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                        Text(turn.prompt, modifier = Modifier.widthIn(max = 310.dp).clip(RoundedCornerShape(22.dp, 22.dp, 6.dp, 22.dp)).background(MaterialTheme.colorScheme.primaryContainer).padding(14.dp), color = MaterialTheme.colorScheme.onPrimaryContainer)
                    }
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                        NawakMark(Modifier.size(28.dp))
                        Spacer(Modifier.width(10.dp))
                        Column(Modifier.weight(1f)) {
                            Text("NawakAi", fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelLarge)
                            Spacer(Modifier.height(4.dp))
                            Surface(
                                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
                                shape = RoundedCornerShape(14.dp)
                            ) {
                                Column(Modifier.padding(12.dp)) {
                                    Text(
                                        if (turn.destination == WorkDestination.STUDIO) "Disarankan: NawakStudio" else "Disarankan: NawakNgobrol",
                                        fontWeight = FontWeight.SemiBold,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    Spacer(Modifier.height(4.dp))
                                    Text(turn.routingReason, style = MaterialTheme.typography.bodyMedium, lineHeight = 21.sp)
                                    Text(
                                        "Pratinjau routing lokal · AI provider dan eksekusi task belum dihubungkan.",
                                        modifier = Modifier.padding(top = 7.dp),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (turn.destination == WorkDestination.STUDIO) {
                                        TextButton(onClick = onOpenStudio) { Text("Buka NawakStudio") }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        Surface(color = MaterialTheme.colorScheme.background, shadowElevation = 8.dp) {
            Column(Modifier.fillMaxWidth().navigationBarsPadding().imePadding().padding(horizontal = 14.dp, vertical = 10.dp)) {
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(28.dp)).background(MaterialTheme.colorScheme.surface).padding(start = 8.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(onClick = {}) { Icon(Icons.Default.AttachFile, contentDescription = "Attach file", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
                    androidx.compose.foundation.text.BasicTextField(
                        value = draft,
                        onValueChange = onDraft,
                        modifier = Modifier.weight(1f).padding(horizontal = 8.dp),
                        textStyle = MaterialTheme.typography.bodyLarge.copy(color = MaterialTheme.colorScheme.onSurface),
                        decorationBox = { innerTextField ->
                            Box {
                                if (draft.isEmpty()) Text("Tanyakan apa saja...", color = MaterialTheme.colorScheme.onSurfaceVariant)
                                innerTextField()
                            }
                        }
                    )
                    IconButton(onClick = onVoice) { Icon(Icons.Default.Mic, contentDescription = "Voice", tint = MaterialTheme.colorScheme.primary) }
                    IconButton(onClick = { if (draft.isNotBlank()) onSend(draft.trim()) }, enabled = draft.isNotBlank()) {
                        Icon(Icons.Default.Send, contentDescription = "Send", tint = if (draft.isNotBlank()) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                Text("NawakAi dapat membuat kesalahan. Periksa hasil penting.", modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 7.dp), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun SuggestionCard(icon: androidx.compose.ui.graphics.vector.ImageVector, title: String, subtitle: String, onClick: () -> Unit = {}) {
    Surface(
        modifier = Modifier.fillMaxWidth().padding(bottom = 9.dp).clickable(onClick = onClick),
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surface,
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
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
private fun StudioScreen() {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp)) {
        Text("Wujudkan ide\njadi sesuatu.", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold)
        Text("Workspace untuk membangun dan menguji project dengan bantuan AI.", modifier = Modifier.padding(top = 8.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(22.dp))
        Button(onClick = {}, modifier = Modifier.fillMaxWidth().height(54.dp), shape = RoundedCornerShape(18.dp)) {
            Icon(Icons.Default.Add, null); Spacer(Modifier.width(8.dp)); Text("Buat project baru")
        }
        Spacer(Modifier.height(26.dp))
        Text("Mulai dari jenis project", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(12.dp))
        StudioProjectCard(Icons.Default.Apps, "Android App", "Buat aplikasi Android dan siapkan build APK.")
        StudioProjectCard(Icons.Default.Code, "Website", "Bangun website dan web application.")
        StudioProjectCard(Icons.Default.GraphicEq, "Game", "Rancang game dan prototype interaktif.")
        Spacer(Modifier.height(22.dp))
        Text("Recent projects", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(10.dp))
        Surface(color = MaterialTheme.colorScheme.surface, shape = RoundedCornerShape(18.dp), border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)) {
            Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.FolderOpen, null, tint = MaterialTheme.colorScheme.primary)
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text("Belum ada project", fontWeight = FontWeight.Medium)
                    Text("Project yang dibuat akan muncul di sini.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        Text("Prototype UI · Build engine belum dihubungkan", modifier = Modifier.padding(top = 18.dp), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun StudioProjectCard(icon: androidx.compose.ui.graphics.vector.ImageVector, title: String, description: String) {
    Surface(Modifier.fillMaxWidth().padding(bottom = 10.dp).clickable { }, color = MaterialTheme.colorScheme.surface, shape = RoundedCornerShape(18.dp), border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(MaterialTheme.colorScheme.secondaryContainer), contentAlignment = Alignment.Center) {
                Icon(icon, null, tint = MaterialTheme.colorScheme.onSecondaryContainer)
            }
            Spacer(Modifier.width(13.dp))
            Column(Modifier.weight(1f)) {
                Text(title, fontWeight = FontWeight.SemiBold)
                Text(description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun VoiceScreen() {
    Column(Modifier.fillMaxSize().padding(horizontal = 24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Text("NawakVoice", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
        Text("Teman bicara sekaligus pusat kendali pekerjaanmu.", modifier = Modifier.padding(top = 6.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(34.dp))
        VoiceOrb(Modifier.size(240.dp))
        Spacer(Modifier.height(30.dp))
        Text("Siap mendengarkan", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Medium)
        Text("Tekan tombol mikrofon untuk memulai percakapan.", modifier = Modifier.padding(top = 6.dp), color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
        Spacer(Modifier.height(26.dp))
        FilledIconButton(onClick = {}, modifier = Modifier.size(68.dp), shape = CircleShape) {
            Icon(Icons.Default.Mic, contentDescription = "Start voice session", modifier = Modifier.size(30.dp))
        }
        Text("Voice engine belum dihubungkan · UI prototype", modifier = Modifier.padding(top = 22.dp), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun VoiceOrb(modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "voice-orb")
    val pulse by transition.animateFloat(
        initialValue = 0.94f, targetValue = 1.04f,
        animationSpec = infiniteRepeatable(tween(2200, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "pulse"
    )
    Canvas(modifier) {
        val center = Offset(size.width / 2, size.height / 2)
        val radius = size.minDimension * 0.36f * pulse
        drawCircle(Color(0xFF344A83).copy(alpha = 0.22f), radius = radius * 1.55f, center = center)
        drawCircle(Brush.radialGradient(listOf(Color(0xFFB7F6F3), Color(0xFF35CDE8), Color(0xFF416DEB), Color(0xFF8B45D6), Color(0xFFEC6DBB), Color.Transparent), center, radius * 1.35f), radius = radius, center = center)
        drawCircle(Brush.radialGradient(listOf(Color(0xFF171D3B), Color(0xFF070B17)), center + Offset(radius * 0.18f, radius * 0.18f), radius * 0.92f), radius = radius * 0.69f, center = center)
        drawCircle(Color.White.copy(alpha = 0.12f), radius = size.minDimension * 0.47f, center = center, style = Stroke(width = 1.dp.toPx()))
    }
}

@Composable
private fun SkillsScreen() {
    val groups = listOf(
        "Everyday" to listOf("Writing assistant" to "Draft email, rewrite, summarize and brainstorm.", "PDF & documents" to "Create, read and organize documents.", "Research" to "Collect sources and produce structured summaries.", "Translator" to "Translate text while preserving tone and context."),
        "Creative" to listOf("Image creator" to "Turn a prompt into an original visual.", "Image editor" to "Make controlled edits to an existing image.", "Presentation maker" to "Turn an idea into a clear slide outline."),
        "Developer" to listOf("Android app builder" to "Plan, implement, test and package Android apps.", "Website builder" to "Create responsive websites and web apps.", "Game builder" to "Prototype gameplay, systems and assets.", "Debug & QA" to "Inspect code, diagnose issues and run checks.")
    )
    var search by remember { mutableStateOf("") }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp)) {
        Text("Skills that get work done", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold)
        Text("Reusable capabilities that Nawak can call when your task needs them.", modifier = Modifier.padding(top = 6.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(18.dp))
        OutlinedTextField(value = search, onValueChange = { search = it }, modifier = Modifier.fillMaxWidth(), placeholder = { Text("Search skills") }, leadingIcon = { Icon(Icons.Default.Search, null) }, singleLine = true, shape = RoundedCornerShape(18.dp))
        groups.forEach { (group, skills) ->
            val visible = skills.filter { (name, desc) -> name.contains(search, true) || desc.contains(search, true) }
            if (visible.isNotEmpty()) {
                Text(group, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(top = 22.dp, bottom = 10.dp))
                visible.forEach { (name, desc) ->
                    Surface(Modifier.fillMaxWidth().padding(bottom = 9.dp).clickable { }, color = MaterialTheme.colorScheme.surface, shape = RoundedCornerShape(18.dp), border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)) {
                        Row(Modifier.padding(15.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(42.dp).clip(RoundedCornerShape(14.dp)).background(MaterialTheme.colorScheme.secondaryContainer), contentAlignment = Alignment.Center) {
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
        Text("Skill execution is not connected in this UI prototype.", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 14.dp))
    }
}

@Composable
private fun SettingsScreen() {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp)) {
        Text("Pengaturan", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold)
        Text("Atur pengalaman NawakAi sesuai kebutuhanmu.", modifier = Modifier.padding(top = 6.dp, bottom = 20.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
        SettingsGroup("PERSONAL", listOf("Account & profile", "Appearance", "Language & region", "Memory & personalization"))
        SettingsGroup("AI WORKSPACE", listOf("Models & providers", "Voice & speech", "Agents & skills", "Studio & build environment"))
        SettingsGroup("APP & PRIVACY", listOf("Notifications", "Privacy & security", "Storage & files", "GitHub & integrations", "Data export & account deletion"))
        SettingsGroup("ABOUT", listOf("Help & feedback", "About NawakAi"))
        Text("NawakAi vNext · UI prototype 0.1.0", modifier = Modifier.padding(top = 12.dp, bottom = 20.dp), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun SettingsGroup(title: String, rows: List<String>) {
    Text(title, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold, modifier = Modifier.padding(bottom = 9.dp, top = 10.dp))
    Surface(color = MaterialTheme.colorScheme.surface, shape = RoundedCornerShape(20.dp), border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)) {
        Column {
            rows.forEachIndexed { index, row ->
                Row(Modifier.fillMaxWidth().clickable { }.padding(horizontal = 16.dp, vertical = 15.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(row, modifier = Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
                    Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                if (index != rows.lastIndex) HorizontalDivider(Modifier.padding(start = 16.dp), color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.55f))
            }
        }
    }
}

@Composable
private fun NawakMark(modifier: Modifier = Modifier) {
    Box(modifier.clip(RoundedCornerShape(15.dp)).background(Brush.linearGradient(listOf(Color(0xFF1CCBE0), Color(0xFF6B73E8), Color(0xFFB36BE6)))), contentAlignment = Alignment.Center) {
        Icon(Icons.Default.SmartToy, contentDescription = "NawakAi", tint = Color.White, modifier = Modifier.fillMaxSize(0.62f))
    }
}
