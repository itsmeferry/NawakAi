package com.nawakai.fsw.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

private data class OnboardingPage(
    val eyebrow: String,
    val title: String,
    val description: String
)

@Composable
fun OnboardingScreen(onFinish: () -> Unit) {
    val pages = listOf(
        OnboardingPage("WELCOME TO NAWAKAI", "Satu AI. Banyak kemungkinan.", "Ngobrol untuk pekerjaan sehari-hari, bangun project di Studio, atau kendalikan semuanya lewat Voice."),
        OnboardingPage("MAKE IT YOURS", "Mulai dengan preferensimu.", "Bahasa akan mengikuti bahasa perangkat. Kamu bisa mengubah preferensi kapan saja di Pengaturan."),
        OnboardingPage("YOUR DATA, YOUR CHOICE", "Kamu tetap memegang kendali.", "Memory bersifat opsional. Izin mikrofon dan notifikasi akan diminta hanya saat fitur terkait digunakan."),
        OnboardingPage("ONE WORKSPACE", "Tiga cara untuk bekerja.", "Ngobrol untuk tugas ringan. Studio untuk project kompleks. Voice untuk berbicara dan mengarahkan pekerjaan.")
    )
    var page by remember { mutableIntStateOf(0) }
    var displayName by remember { mutableStateOf("") }
    var memoryEnabled by remember { mutableStateOf(false) }
    var selectedLanguage by remember { mutableStateOf("System default") }

    Column(
        Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 20.dp)
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(42.dp).background(
                    Brush.linearGradient(listOf(Color(0xFF27C9DE), Color(0xFF6877E8), Color(0xFFB36BE6))),
                    RoundedCornerShape(14.dp)
                ), contentAlignment = Alignment.Center
            ) { Icon(Icons.Default.AutoAwesome, null, tint = Color.White) }
            Spacer(Modifier.width(12.dp))
            Column {
                Text("NawakAi", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Text("Your personal AI workspace", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.weight(1f))
            TextButton(onClick = onFinish) { Text("Lewati") }
        }

        Spacer(Modifier.height(44.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
            pages.forEachIndexed { index, _ ->
                Box(
                    Modifier.weight(1f).height(4.dp).background(
                        if (index <= page) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant,
                        RoundedCornerShape(4.dp)
                    )
                )
            }
        }
        Spacer(Modifier.height(34.dp))
        Box(
            Modifier.fillMaxWidth().height(180.dp).background(
                Brush.linearGradient(listOf(MaterialTheme.colorScheme.primaryContainer, MaterialTheme.colorScheme.tertiaryContainer, MaterialTheme.colorScheme.secondaryContainer)),
                RoundedCornerShape(30.dp)
            ), contentAlignment = Alignment.Center
        ) {
            when (page) {
                0 -> Icon(Icons.Default.AutoAwesome, null, modifier = Modifier.size(88.dp), tint = MaterialTheme.colorScheme.onPrimaryContainer)
                1 -> Icon(Icons.Default.Tune, null, modifier = Modifier.size(88.dp), tint = MaterialTheme.colorScheme.onSecondaryContainer)
                2 -> Icon(Icons.Default.Lock, null, modifier = Modifier.size(88.dp), tint = MaterialTheme.colorScheme.onTertiaryContainer)
                else -> Row(horizontalArrangement = Arrangement.spacedBy(18.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.AutoAwesome, null, modifier = Modifier.size(46.dp), tint = MaterialTheme.colorScheme.onPrimaryContainer)
                    Icon(Icons.Default.GraphicEq, null, modifier = Modifier.size(58.dp), tint = MaterialTheme.colorScheme.onSecondaryContainer)
                    Icon(Icons.Default.Tune, null, modifier = Modifier.size(46.dp), tint = MaterialTheme.colorScheme.onTertiaryContainer)
                }
            }
        }
        Spacer(Modifier.height(30.dp))
        Text(pages[page].eyebrow, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(10.dp))
        Text(pages[page].title, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(10.dp))
        Text(pages[page].description, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)

        when (page) {
            1 -> {
                Spacer(Modifier.height(22.dp))
                OutlinedTextField(
                    value = displayName, onValueChange = { displayName = it },
                    modifier = Modifier.fillMaxWidth(), label = { Text("Nama panggilan (opsional)") },
                    singleLine = true, shape = RoundedCornerShape(16.dp)
                )
                Spacer(Modifier.height(12.dp))
                Text("Bahasa aplikasi", style = MaterialTheme.typography.labelLarge)
                Spacer(Modifier.height(6.dp))
                listOf("System default", "Bahasa Indonesia", "English").forEach { option ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = selectedLanguage == option, onClick = { selectedLanguage = option })
                        Text(option, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
            2 -> {
                Spacer(Modifier.height(18.dp))
                Surface(color = MaterialTheme.colorScheme.surface, shape = RoundedCornerShape(18.dp)) {
                    Column(Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("Memory personal", fontWeight = FontWeight.SemiBold)
                                Text("Izinkan Nawak mengingat preferensi untuk percakapan berikutnya.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Switch(checked = memoryEnabled, onCheckedChange = { memoryEnabled = it })
                        }
                        HorizontalDivider(Modifier.padding(vertical = 12.dp))
                        Text("Mikrofon dan notifikasi tidak diminta sekarang. NawakAi akan meminta izin saat kamu mengaktifkan fitur tersebut.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
            3 -> {
                Spacer(Modifier.height(20.dp))
                listOf(
                    "NawakNgobrol" to "Tanya, tulis, rangkum, buat file dan gambar.",
                    "NawakStudio" to "Bangun aplikasi Android, website dan game.",
                    "NawakVoice" to "Bicara dan arahkan pekerjaan dengan suara."
                ).forEach { (title, desc) ->
                    Surface(Modifier.fillMaxWidth().padding(bottom = 9.dp), color = MaterialTheme.colorScheme.surface, shape = RoundedCornerShape(17.dp)) {
                        Column(Modifier.padding(15.dp)) {
                            Text(title, fontWeight = FontWeight.SemiBold)
                            Text(desc, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(28.dp))
        Button(
            onClick = { if (page == pages.lastIndex) onFinish() else page++ },
            modifier = Modifier.fillMaxWidth().height(54.dp), shape = RoundedCornerShape(18.dp)
        ) { Text(if (page == pages.lastIndex) "Mulai menggunakan NawakAi" else "Lanjutkan") }
        if (page > 0) {
            TextButton(onClick = { page-- }, modifier = Modifier.align(Alignment.CenterHorizontally)) { Text("Kembali") }
        }
        Spacer(Modifier.height(18.dp))
    }
}
