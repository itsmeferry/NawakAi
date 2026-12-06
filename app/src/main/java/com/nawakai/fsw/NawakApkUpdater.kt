package com.nawakai.fsw

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.io.BufferedInputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

data class NawakApkReleaseInfo(
    val version: String,
    val tagName: String,
    val title: String,
    val releaseNotes: String,
    val apkName: String,
    val apkDownloadUrl: String,
    val apkSizeBytes: Long
)

enum class NawakApkCheckStatus {
    IDLE,
    UP_TO_DATE,
    UPDATE_AVAILABLE,
    NO_RELEASE,
    ERROR
}

data class NawakApkCheckResult(
    val status: NawakApkCheckStatus,
    val release: NawakApkReleaseInfo? = null,
    val message: String = ""
)

data class NawakApkDownloadProgress(
    val active: Boolean = false,
    val percent: Int = 0,
    val downloadedBytes: Long = 0L,
    val totalBytes: Long = 0L
)

enum class NawakApkInstallOutcome {
    LAUNCHED,
    NEEDS_PERMISSION,
    ERROR
}

object NawakApkUpdater {
    const val CURRENT_VERSION = "0.3.0"
    private const val RELEASES_URL =
        "https://api.github.com/repos/itsmeferry/NawakAi/releases?per_page=10"

    fun getInstalledVersionName(context: Context): String {
        return runCatching {
            val info = context.packageManager.getPackageInfo(context.packageName, 0)
            info.versionName?.takeIf { it.isNotBlank() } ?: CURRENT_VERSION
        }.getOrElse { CURRENT_VERSION }
    }

    fun normalizeVersionTag(rawTag: String): String {
        val cleaned = rawTag.trim().removePrefix("v").removePrefix("V")
        val match = Regex("""\d+(?:\.\d+)+""").find(cleaned)
        return match?.value ?: ""
    }

    /**
     * Returns 1 if remoteVersion > currentVersion, -1 if older, 0 if equal.
     */
    fun compareVersions(currentVersion: String, remoteVersion: String): Int {
        val cur = normalizeVersionTag(currentVersion)
            .split('.')
            .map { it.toIntOrNull() ?: 0 }
        val rem = normalizeVersionTag(remoteVersion)
            .split('.')
            .map { it.toIntOrNull() ?: 0 }
        val maxLen = maxOf(cur.size, rem.size, 3)
        for (i in 0 until maxLen) {
            val c = cur.getOrElse(i) { 0 }
            val r = rem.getOrElse(i) { 0 }
            if (r > c) return 1
            if (r < c) return -1
        }
        return 0
    }

    fun formatSizeMb(bytes: Long): String {
        if (bytes <= 0L) return "0.0 MB"
        val mb = bytes.toDouble() / (1024.0 * 1024.0)
        return String.format(Locale.US, "%.1f MB", mb)
    }

    fun canInstallPackages(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.packageManager.canRequestPackageInstalls()
        } else {
            true
        }
    }

    fun openInstallPermissionSettings(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val intent = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:${context.packageName}")
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        }
    }

    suspend fun checkLatestRelease(
        installedVersion: String = CURRENT_VERSION
    ): NawakApkCheckResult = withContext(Dispatchers.IO) {
        runCatching {
            val conn = (URL(RELEASES_URL).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 15000
                readTimeout = 15000
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("User-Agent", "NawakAi-Android-Updater")
            }
            try {
                val code = conn.responseCode
                if (code == 404) {
                    return@runCatching NawakApkCheckResult(
                        status = NawakApkCheckStatus.NO_RELEASE,
                        message = "Belum ada rilis APK tersedia di GitHub Releases."
                    )
                }
                if (code !in 200..299) {
                    return@runCatching NawakApkCheckResult(
                        status = NawakApkCheckStatus.ERROR,
                        message = "GitHub Releases mengembalikan status HTTP $code."
                    )
                }
                val raw = conn.inputStream.bufferedReader().use { it.readText() }
                val arr = JSONArray(raw)
                var best: NawakApkReleaseInfo? = null
                for (i in 0 until arr.length()) {
                    val item = arr.optJSONObject(i) ?: continue
                    if (item.optBoolean("draft", false)) continue
                    val tagName = item.optString("tag_name", "")
                    val ver = normalizeVersionTag(tagName)
                    if (ver.isBlank()) continue
                    val assets = item.optJSONArray("assets") ?: continue
                    var apkUrl = ""
                    var apkName = ""
                    var apkSize = 0L
                    for (j in 0 until assets.length()) {
                        val asset = assets.optJSONObject(j) ?: continue
                        val name = asset.optString("name", "")
                        if (name.lowercase(Locale.US).endsWith(".apk")) {
                            apkName = name
                            apkUrl = asset.optString("browser_download_url", "")
                            apkSize = asset.optLong("size", 0L)
                            break
                        }
                    }
                    if (apkUrl.isBlank()) continue
                    val candidate = NawakApkReleaseInfo(
                        version = ver,
                        tagName = tagName,
                        title = item.optString("name", "NawakAi $tagName").ifBlank { "NawakAi $tagName" },
                        releaseNotes = item.optString("body", "").trim()
                            .ifBlank { "Pembaruan NawakAi dengan perbaikan bug dan peningkatan performa." },
                        apkName = apkName.ifBlank { "nawakai-$ver.apk" },
                        apkDownloadUrl = apkUrl,
                        apkSizeBytes = apkSize
                    )
                    if (best == null || compareVersions(best.version, candidate.version) == 1) {
                        best = candidate
                    }
                }
                if (best == null) {
                    NawakApkCheckResult(
                        status = NawakApkCheckStatus.NO_RELEASE,
                        message = "Belum ditemukan berkas APK pada GitHub Releases."
                    )
                } else if (compareVersions(installedVersion, best.version) == 1) {
                    NawakApkCheckResult(
                        status = NawakApkCheckStatus.UPDATE_AVAILABLE,
                        release = best,
                        message = "Pembaruan v${best.version} tersedia."
                    )
                } else {
                    NawakApkCheckResult(
                        status = NawakApkCheckStatus.UP_TO_DATE,
                        release = best,
                        message = "NawakAi v$installedVersion sudah versi terbaru."
                    )
                }
            } finally {
                conn.disconnect()
            }
        }.getOrElse { err ->
            NawakApkCheckResult(
                status = NawakApkCheckStatus.ERROR,
                message = err.message ?: "Gagal memeriksa pembaruan APK."
            )
        }
    }

    private fun openFollowingRedirects(rawUrl: String): HttpURLConnection {
        var current = rawUrl
        repeat(6) {
            val conn = (URL(current).openConnection() as HttpURLConnection).apply {
                instanceFollowRedirects = false
                connectTimeout = 20000
                readTimeout = 30000
                setRequestProperty("User-Agent", "NawakAi-Android-Updater")
            }
            val code = conn.responseCode
            if (code == HttpURLConnection.HTTP_MOVED_TEMP ||
                code == HttpURLConnection.HTTP_MOVED_PERM ||
                code == HttpURLConnection.HTTP_SEE_OTHER ||
                code == 307 ||
                code == 308
            ) {
                val next = conn.getHeaderField("Location")
                conn.disconnect()
                if (next.isNullOrBlank()) {
                    throw IllegalStateException("Redirect URL kosong saat mengunduh APK.")
                }
                current = next
            } else {
                return conn
            }
        }
        throw IllegalStateException("Terlalu banyak redirect saat mengunduh APK.")
    }

    suspend fun downloadApkToCache(
        context: Context,
        release: NawakApkReleaseInfo,
        onProgress: (NawakApkDownloadProgress) -> Unit
    ): Result<File> = withContext(Dispatchers.IO) {
        runCatching {
            val updatesDir = File(context.cacheDir, "updates").apply {
                if (!exists()) mkdirs()
            }
            updatesDir.listFiles()?.forEach { old ->
                if (old.isFile && old.name.endsWith(".apk")) {
                    old.delete()
                }
            }
            val safeName = release.apkName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
                .ifBlank { "nawakai-update.apk" }
            val target = File(updatesDir, safeName)
            val conn = openFollowingRedirects(release.apkDownloadUrl)
            try {
                val code = conn.responseCode
                if (code !in 200..299) {
                    throw IllegalStateException("Unduhan APK gagal (HTTP $code).")
                }
                val contentLength = conn.contentLengthLong
                val totalBytes = if (contentLength > 0L) contentLength else release.apkSizeBytes
                var downloaded = 0L
                var lastReport = 0L
                BufferedInputStream(conn.inputStream, 16 * 1024).use { input ->
                    FileOutputStream(target).use { output ->
                        val buf = ByteArray(16 * 1024)
                        while (true) {
                            val read = input.read(buf)
                            if (read == -1) break
                            output.write(buf, 0, read)
                            downloaded += read
                            val now = System.currentTimeMillis()
                            if (now - lastReport >= 140L) {
                                val pct = if (totalBytes > 0L) {
                                    ((downloaded * 100L) / totalBytes).toInt().coerceIn(0, 99)
                                } else {
                                    50
                                }
                                withContext(Dispatchers.Main) {
                                    onProgress(
                                        NawakApkDownloadProgress(
                                            active = true,
                                            percent = pct,
                                            downloadedBytes = downloaded,
                                            totalBytes = maxOf(totalBytes, downloaded)
                                        )
                                    )
                                }
                                lastReport = now
                            }
                        }
                        output.flush()
                    }
                }
                withContext(Dispatchers.Main) {
                    onProgress(
                        NawakApkDownloadProgress(
                            active = false,
                            percent = 100,
                            downloadedBytes = target.length(),
                            totalBytes = maxOf(totalBytes, target.length())
                        )
                    )
                }
                target
            } finally {
                conn.disconnect()
            }
        }
    }

    fun installApkFile(context: Context, apkFile: File): NawakApkInstallOutcome {
        return try {
            if (!apkFile.exists()) return NawakApkInstallOutcome.ERROR
            if (!canInstallPackages(context)) {
                openInstallPermissionSettings(context)
                return NawakApkInstallOutcome.NEEDS_PERMISSION
            }
            val apkUri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                apkFile
            )
            val intent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(apkUri, "application/vnd.android.package-archive")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            NawakApkInstallOutcome.LAUNCHED
        } catch (_: Exception) {
            NawakApkInstallOutcome.ERROR
        }
    }
}
