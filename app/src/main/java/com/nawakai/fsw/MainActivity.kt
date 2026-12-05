package com.nawakai.fsw

import android.app.Activity
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material.icons.filled.WifiOff
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import kotlinx.coroutines.launch
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.core.view.WindowCompat
import androidx.compose.foundation.shape.RoundedCornerShape

private val AuroraInk = Color(0xFF181622)
private val AuroraPink = Color(0xFFF472B6)
private val AuroraPearl = Color(0xFFFAF5FF)
private val AuroraRose = Color(0xFFEC4899)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { NawakTheme { ComponentCoverageScreen() } }
    }
}

@Composable
private fun NawakTheme(content: @Composable () -> Unit) {
    val context = LocalContext.current
    val dark = androidx.compose.foundation.isSystemInDarkTheme()
    val view = LocalView.current
    val dynamic = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
    val scheme = if (dynamic) {
        if (dark)
            dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
    } else if (dark) {
        darkColorScheme(
            primary = Color(0xFFF9A8D4), onPrimary = Color(0xFF48132F),
            primaryContainer = Color(0xFF7B2856), onPrimaryContainer = Color(0xFFFFD9EC),
            background = AuroraInk, surface = Color(0xFF1D1A29),
            onBackground = AuroraPearl, onSurface = AuroraPearl,
            secondary = Color(0xFFD7B8F4)
        )
    } else {
        lightColorScheme(
            primary = Color(0xFFB83280), onPrimary = Color.White,
            primaryContainer = Color(0xFFF9D7EB), onPrimaryContainer = Color(0xFF4A1234),
            background = AuroraPearl, surface = Color.White,
            onBackground = Color(0xFF211B26), onSurface = Color(0xFF211B26),
            secondary = Color(0xFF7541A8)
        )
    }
    SideEffect {
        val activity = view.context as? Activity
        activity?.window?.let { window ->
            window.statusBarColor = scheme.background.toArgb()
            window.navigationBarColor = scheme.background.toArgb()
            WindowCompat.getInsetsController(window, view).apply {
                isAppearanceLightStatusBars = !dark
                isAppearanceLightNavigationBars = !dark
            }
        }
    }
    MaterialTheme(colorScheme = scheme, typography = Typography(), content = content)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ComponentCoverageScreen() {
    var selected by remember { mutableIntStateOf(0) }
    var menuExpanded by remember { mutableStateOf(false) }
    var sheetVisible by remember { mutableStateOf(false) }
    var showDialog by remember { mutableStateOf(false) }
    var showOffline by remember { mutableStateOf(false) }
    var showError by remember { mutableStateOf(false) }
    var streaming by remember { mutableStateOf(false) }
    var draft by remember { mutableStateOf("") }
    val assistantMessage = "Hai! Aku NawakAi. Komponen ini adalah preview UI, belum terhubung ke AI."
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val notify: (String) -> Unit = { text -> scope.launch { snackbar.showSnackbar(text) } }

    BoxWithConstraints(Modifier.fillMaxSize()) {
        val compact = maxWidth < 600.dp
        val expanded = maxWidth >= 840.dp
        Scaffold(
            topBar = {
                TopAppBar(
                    title = {
                        Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                            Text("NawakAi", fontWeight = FontWeight.Bold)
                            Text(if (compact) "Phase 01 · UI Preview" else "Your AI workspace · Phase 01 Preview", style = MaterialTheme.typography.labelSmall)
                        }
                    },
                    actions = {
                        IconButton(onClick = { menuExpanded = true }) { Icon(Icons.Default.MoreVert, contentDescription = "Buka menu") }
                        DropdownMenu(expanded = menuExpanded, onDismissRequest = { menuExpanded = false }) {
                            DropdownMenuItem(text = { Text("Tentang preview") }, onClick = { menuExpanded = false; showDialog = true })
                            DropdownMenuItem(text = { Text("Simulasikan offline") }, onClick = { menuExpanded = false; showOffline = !showOffline })
                            DropdownMenuItem(text = { Text("Simulasikan error") }, onClick = { menuExpanded = false; showError = !showError })
                        }
                    }
                )
            },
            snackbarHost = { SnackbarHost(snackbar) },
            bottomBar = {
                if (compact) NavigationBar {
                    NavigationBarItem(selected == 0, { selected = 0 }, icon = { Icon(Icons.Default.Home, null) }, label = { Text("UI Kit") })
                    NavigationBarItem(selected == 1, { selected = 1 }, icon = { Icon(Icons.Default.ChatBubbleOutline, null) }, label = { Text("Chat") })
                    NavigationBarItem(selected == 2, { selected = 2 }, icon = { Icon(Icons.Default.Tune, null) }, label = { Text("States") })
                }
            }
        ) { padding ->
            Row(Modifier.fillMaxSize().padding(padding)) {
                if (!compact) NavigationRail(
                    header = {
                        Surface(shape = RoundedCornerShape(16.dp), color = MaterialTheme.colorScheme.primaryContainer, modifier = Modifier.padding(bottom = 16.dp).size(48.dp)) {
                            Box(contentAlignment = Alignment.Center) { Icon(Icons.Default.SmartToy, "NawakAi", tint = MaterialTheme.colorScheme.onPrimaryContainer) }
                        }
                    }
                ) {
                    NavigationRailItem(selected == 0, { selected = 0 }, icon = { Icon(Icons.Default.Home, null) }, label = { Text("UI Kit") })
                    NavigationRailItem(selected == 1, { selected = 1 }, icon = { Icon(Icons.Default.ChatBubbleOutline, null) }, label = { Text("Chat") })
                    NavigationRailItem(selected == 2, { selected = 2 }, icon = { Icon(Icons.Default.Tune, null) }, label = { Text("States") })
                }
                Box(Modifier.weight(1f).fillMaxHeight(), contentAlignment = Alignment.TopCenter) {
                    Column(
                        Modifier.fillMaxWidth().widthIn(max = if (expanded) 1120.dp else 900.dp).fillMaxHeight()
                            .padding(horizontal = if (compact) 16.dp else 24.dp)
                    ) {
                        Surface(Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 12.dp), shape = RoundedCornerShape(22.dp), color = MaterialTheme.colorScheme.primaryContainer) {
                            Row(Modifier.padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                                Surface(shape = RoundedCornerShape(14.dp), color = MaterialTheme.colorScheme.primary, modifier = Modifier.size(42.dp)) {
                                    Box(contentAlignment = Alignment.Center) { Icon(Icons.Default.SmartToy, "NawakAi", tint = MaterialTheme.colorScheme.onPrimary) }
                                }
                                Spacer(Modifier.width(12.dp))
                                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text("Your AI workspace", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onPrimaryContainer)
                                    Text("Adaptive layout · ${if (compact) "Compact" else if (expanded) "Expanded" else "Medium"}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onPrimaryContainer)
                                }
                                Surface(shape = RoundedCornerShape(50), color = MaterialTheme.colorScheme.surface.copy(alpha = 0.7f)) {
                                    Text("BETA", Modifier.padding(horizontal = 10.dp, vertical = 6.dp), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                        when (selected) {
                            0 -> ComponentGallery({ sheetVisible = true }, { showDialog = true }, { menuExpanded = true }, notify) { showError = false; showOffline = false }
                            1 -> ConversationPreview(assistantMessage, draft, { draft = it }, streaming, { streaming = !streaming }, { showDialog = true }, notify)
                            else -> StateGallery(showOffline, showError, { showOffline = it }, { showError = it }) { showOffline = false; showError = false }
                        }
                    }
                }
            }
        }
    }
    if (sheetVisible) ModalBottomSheet(onDismissRequest = { sheetVisible = false }) {
        Column(Modifier.fillMaxWidth().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Skill & tools", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Text("Bottom sheet preview dengan handle, konten, dan area aksi.")
            listOf("Research", "Writing", "Coding").forEach { item -> AssistChip(onClick = { notify("$item dipilih (demo)") }, label = { Text(item) }) }
            Button(onClick = { sheetVisible = false }, Modifier.fillMaxWidth()) { Text("Selesai") }
            Spacer(Modifier.height(24.dp))
        }
    }
    if (showDialog) AlertDialog(
        onDismissRequest = { showDialog = false },
        title = { Text("Preview NawakAi") },
        text = { Text("Ini adalah Android Compose UI foundation. AI, akun, penyimpanan, dan attachment asli belum diaktifkan.") },
        confirmButton = { TextButton(onClick = { showDialog = false }) { Text("Mengerti") } }
    )
}

@Composable
private fun ComponentGallery(
    onSheet: () -> Unit, onDialog: () -> Unit, onMenu: () -> Unit,
    onSnackbar: (String) -> Unit, onRetry: () -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { Text("Component coverage", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold) }
        item { Text("Preview interaktif untuk komponen yang sebelumnya belum tercakup.", color = MaterialTheme.colorScheme.onSurfaceVariant) }
        item {
            CoverageCard("Bottom sheet", "Modal, dismiss, safe content area") {
                Button(onClick = onSheet) { Text("Buka bottom sheet") }
            }
        }
        item {
            CoverageCard("Menu", "Overflow actions dan menu dismissal") {
                OutlinedButton(onClick = onMenu) { Icon(Icons.Default.MoreVert, null); Spacer(Modifier.width(8.dp)); Text("Menu ada di kanan atas") }
            }
        }
        item {
            CoverageCard("Tabs", "TabRow dengan selected state") {
                Text("Gunakan tab Komponen / Percakapan / States di bagian atas.")
            }
        }
        item {
            CoverageCard("Streaming", "Representasi status respons bertahap") {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                    Spacer(Modifier.width(10.dp)); Text("NawakAi sedang mengetik…")
                }
            }
        }
        item {
            CoverageCard("Attachment placeholder", "Affordance visual saja; belum memilih atau mengunggah file") {
                OutlinedButton(onClick = onDialog) { Icon(Icons.Default.AttachFile, null); Text("Lampiran (demo)") }
            }
        }
        item {
            CoverageCard("Message actions", "Copy, retry, feedback; aksi lokal preview") {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    IconButton(onClick = { onSnackbar("Aksi salin tersedia pada pesan percakapan (demo)") }) { Icon(Icons.Default.ContentCopy, contentDescription = "Salin (demo)") }
                    IconButton(onClick = onRetry) { Icon(Icons.Default.Refresh, contentDescription = "Coba lagi / reset state") }
                    TextButton(onClick = { onSnackbar("Feedback demo dicatat secara lokal saja") }) { Text("Feedback") }
                    Text("Aksi pesan", Modifier.align(Alignment.CenterVertically))
                }
            }
        }
    }
}

@Composable
private fun ConversationPreview(
    message: String, draft: String, onDraftChange: (String) -> Unit, streaming: Boolean,
    onStreaming: () -> Unit, onAttach: () -> Unit, onNotify: (String) -> Unit
) {
    val clipboard = LocalClipboardManager.current
    Column(Modifier.fillMaxSize().imePadding().padding(vertical = 8.dp)) {
        Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Conversation", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Text("A focused workspace for your AI conversations.", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
            Surface(shape = RoundedCornerShape(24.dp), color = MaterialTheme.colorScheme.surfaceVariant) {
                Column(Modifier.fillMaxWidth().padding(18.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.primaryContainer, modifier = Modifier.size(34.dp)) {
                            Box(contentAlignment = Alignment.Center) { Icon(Icons.Default.SmartToy, null, tint = MaterialTheme.colorScheme.onPrimaryContainer) }
                        }
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text("NawakAi", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                            Text("Preview assistant", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Spacer(Modifier.weight(1f))
                        if (streaming) AssistChip(onClick = onStreaming, label = { Text("Streaming") })
                    }
                    Spacer(Modifier.height(14.dp))
                    Text(message, style = MaterialTheme.typography.bodyLarge)
                    if (streaming) {
                        Spacer(Modifier.height(12.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CircularProgressIndicator(Modifier.size(14.dp), strokeWidth = 2.dp)
                            Spacer(Modifier.width(8.dp))
                            Text("Streaming response (simulasi)", style = MaterialTheme.typography.labelMedium)
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    Row {
                        TextButton(onClick = { clipboard.setText(AnnotatedString(message)); onNotify("Pesan demo disalin") }) {
                            Icon(Icons.Default.ContentCopy, null); Spacer(Modifier.width(4.dp)); Text("Copy")
                        }
                        TextButton(onClick = onStreaming) { Text(if (streaming) "Stop" else "Simulate stream") }
                        TextButton(onClick = { onNotify("Feedback demo — tidak dikirim ke server") }) { Text("Feedback") }
                    }
                }
            }
            Text("This is a local-only preview. No AI/API request is sent.", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Surface(Modifier.fillMaxWidth().padding(top = 10.dp), shape = RoundedCornerShape(24.dp), color = MaterialTheme.colorScheme.surfaceContainerHigh, tonalElevation = 2.dp) {
            Column(Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                OutlinedTextField(
                    value = draft, onValueChange = onDraftChange, modifier = Modifier.fillMaxWidth(),
                    minLines = 1, maxLines = 5, placeholder = { Text("Message NawakAi…") }, shape = RoundedCornerShape(18.dp)
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = onAttach) { Icon(Icons.Default.AttachFile, "Tambahkan lampiran (demo)") }
                    Text("Attachment", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.weight(1f))
                    FilledIconButton(
                        onClick = {
                            onNotify(if (draft.isBlank()) "Tulis pesan demo terlebih dahulu" else "Pesan demo siap — AI belum terhubung")
                            if (draft.isNotBlank()) onStreaming()
                        },
                        enabled = draft.isNotBlank()
                    ) { Icon(Icons.AutoMirrored.Filled.Send, "Kirim pesan demo") }
                }
            }
        }
    }
}

@Composable
private fun StateGallery(
    offline: Boolean, error: Boolean, onOffline: (Boolean) -> Unit,
    onError: (Boolean) -> Unit, onRetry: () -> Unit
) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("System states", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Offline")
            Spacer(Modifier.weight(1f))
            Switch(checked = offline, onCheckedChange = onOffline)
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Error")
            Spacer(Modifier.weight(1f))
            Switch(checked = error, onCheckedChange = onError)
        }
        when {
            offline -> StateCard("Kamu sedang offline", "Periksa koneksi internet lalu coba lagi.", "Coba lagi", onRetry, Icons.Default.WifiOff)
            error -> StateCard("Terjadi kendala", "Respons belum berhasil dimuat. Ini simulasi error.", "Coba lagi", onRetry, Icons.Default.ErrorOutline)
            else -> StateCard("Belum ada percakapan", "Mulai percakapan baru untuk melihat riwayat di sini.", "Mulai demo", onRetry, Icons.Default.ChatBubbleOutline)
        }
        CoverageCard("Loading / skeleton", "Placeholder konten saat data disiapkan") {
            repeat(3) {
                Surface(Modifier.fillMaxWidth().height(12.dp), color = MaterialTheme.colorScheme.surfaceVariant, shape = RoundedCornerShape(8.dp)) {}
                Spacer(Modifier.height(6.dp))
            }
        }
    }
}

@Composable
private fun CoverageCard(title: String, subtitle: String, content: @Composable ColumnScope.() -> Unit) {
    ElevatedCard(Modifier.fillMaxWidth(), shape = RoundedCornerShape(24.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(title, fontWeight = FontWeight.SemiBold)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            content()
        }
    }
}

@Composable
private fun StateCard(
    title: String, description: String, action: String, onClick: () -> Unit,
    icon: androidx.compose.ui.graphics.vector.ImageVector
) {
    ElevatedCard(shape = RoundedCornerShape(24.dp)) {
        Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Surface(shape = RoundedCornerShape(20.dp), color = MaterialTheme.colorScheme.secondaryContainer, modifier = Modifier.size(64.dp)) {
                Box(contentAlignment = Alignment.Center) { Icon(icon, contentDescription = null, modifier = Modifier.size(30.dp), tint = MaterialTheme.colorScheme.onSecondaryContainer) }
            }
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text(description, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Button(onClick = onClick) { Text(action) }
        }
    }
}
