package com.nawakai.fsw.peripherals

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.FileProvider
import com.nawakai.fsw.BuildConfig
import com.nawakai.fsw.MainActivity
import com.nawakai.fsw.R
import com.nawakai.fsw.data.AppUpdateInfo
import com.nawakai.fsw.data.NawakUserPrefs
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

object NawakUpdater {
    const val RELEASES_API = "https://api.github.com/repos/itsmeferry/NawakAi/releases?per_page=8"
    private const val UPDATE_CHANNEL_ID = "nawakai_updates_channel"
    private const val UPDATE_NOTIF_ID = 9070

    fun currentVersion(): String = BuildConfig.VERSION_NAME

    fun compareSemVer(candidate: String, current: String): Int {
        fun parse(raw: String): Tuple4 {
            val clean = raw.trim().removePrefix("v").removePrefix("V")
            val split = clean.split("-", limit = 2)
            val nums = split[0].split(".").map { it.toIntOrNull() ?: 0 }
            val pre = split.getOrElse(1) { "" }
            return Tuple4(
                nums.getOrElse(0) { 0 },
                nums.getOrElse(1) { 0 },
                nums.getOrElse(2) { 0 },
                pre
            )
        }
        val a = parse(candidate)
        val b = parse(current)
        if (a.major != b.major) return a.major - b.major
        if (a.minor != b.minor) return a.minor - b.minor
        if (a.patch != b.patch) return a.patch - b.patch
        if (a.pre.isEmpty() && b.pre.isNotEmpty()) return 1
        if (a.pre.isNotEmpty() && b.pre.isEmpty()) return -1
        return a.pre.compareTo(b.pre)
    }

    private data class Tuple4(val major: Int, val minor: Int, val patch: Int, val pre: String)

    suspend fun fetchLatestRelease(): Result<AppUpdateInfo> = withContext(Dispatchers.IO) {
        try {
            val conn = (URL(RELEASES_API).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10000
                readTimeout = 10000
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("User-Agent", "NawakAi-Android/${BuildConfig.VERSION_NAME}")
            }
            val code = conn.responseCode
            if (code !in 200..299) {
                conn.disconnect()
                return@withContext Result.failure(IllegalStateException("HTTP $code dari GitHub Releases"))
            }
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            conn.disconnect()
            val arr = JSONArray(body)
            for (i in 0 until arr.length()) {
                val rel = arr.optJSONObject(i) ?: continue
                if (rel.optBoolean("draft", false)) continue
                val tag = rel.optString("tag_name")
                if (tag.isBlank()) continue
                val ver = tag.removePrefix("v").removePrefix("V")
                val assets = rel.optJSONArray("assets")
                var apkUrl: String? = null
                var apkSize = 0L
                if (assets != null) {
                    for (j in 0 until assets.length()) {
                        val a = assets.optJSONObject(j) ?: continue
                        val name = a.optString("name").lowercase()
                        if (name.endsWith(".apk")) {
                            apkUrl = a.optString("browser_download_url").takeIf { it.isNotBlank() }
                            apkSize = a.optLong("size", 0L)
                            break
                        }
                    }
                }
                val isNewer = compareSemVer(ver, currentVersion()) > 0
                return@withContext Result.success(
                    AppUpdateInfo(
                        latestVersion = ver,
                        tagName = tag,
                        releaseName = rel.optString("name", tag),
                        releaseUrl = rel.optString("html_url", "https://github.com/itsmeferry/NawakAi/releases"),
                        apkDownloadUrl = apkUrl,
                        apkSizeBytes = apkSize,
                        notes = rel.optString("body", ""),
                        publishedAt = rel.optString("published_at", ""),
                        isNewer = isNewer
                    )
                )
            }
            Result.failure(IllegalStateException("Belum ada rilis tersedia."))
        } catch (t: Throwable) {
            Result.failure(t)
        }
    }

    private fun ensureUpdateChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            if (mgr.getNotificationChannel(UPDATE_CHANNEL_ID) == null) {
                val ch = NotificationChannel(
                    UPDATE_CHANNEL_ID,
                    "Pembaruan Aplikasi NawakAi",
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = "Notifikasi saat versi APK baru NawakAi tersedia di GitHub Releases"
                }
                mgr.createNotificationChannel(ch)
            }
        }
    }

    @SuppressLint("MissingPermission")
    fun postUpdateNotification(
        context: Context,
        info: AppUpdateInfo,
        prefs: NawakUserPrefs
    ) {
        if (!prefs.notificationsEnabled || !prefs.autoCheckUpdates || !info.isNewer) return
        if (!NawakPermissionHelper.hasNotificationPermission(context)) return
        ensureUpdateChannel(context)
        try {
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("open_updater", true)
            }
            val pending = PendingIntent.getActivity(
                context,
                UPDATE_NOTIF_ID,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val notification = NotificationCompat.Builder(context, UPDATE_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_nawak_launcher)
                .setContentTitle("NawakAi v${info.latestVersion} Tersedia")
                .setContentText("Ketuk untuk mengunduh & memasang APK langsung di dalam aplikasi.")
                .setContentIntent(pending)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .build()
            NotificationManagerCompat.from(context).notify(UPDATE_NOTIF_ID, notification)
        } catch (_: Throwable) {
        }
    }

    suspend fun downloadApkToCache(
        context: Context,
        downloadUrl: String,
        onProgress: (fraction: Float, downloadedBytes: Long, totalBytes: Long) -> Unit
    ): Result<File> = withContext(Dispatchers.IO) {
        try {
            val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
            val outFile = File(updatesDir, "nawakai-update.apk")
            if (outFile.exists()) outFile.delete()
            var currentUrl = downloadUrl
            var conn: HttpURLConnection? = null
            var redirects = 0
            while (redirects < 6) {
                val candidate = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                    instanceFollowRedirects = false
                    connectTimeout = 15000
                    readTimeout = 30000
                    setRequestProperty("User-Agent", "NawakAi-Updater/${BuildConfig.VERSION_NAME}")
                }
                val code = candidate.responseCode
                if (code in 300..399) {
                    val next = candidate.getHeaderField("Location")
                    candidate.disconnect()
                    if (next.isNullOrBlank()) {
                        return@withContext Result.failure(IllegalStateException("Redirect URL kosong"))
                    }
                    currentUrl = next
                    redirects++
                } else {
                    conn = candidate
                    break
                }
            }
            val activeConn = conn ?: return@withContext Result.failure(IllegalStateException("Terlalu banyak redirect"))
            if (activeConn.responseCode !in 200..299) {
                val errCode = activeConn.responseCode
                activeConn.disconnect()
                return@withContext Result.failure(IllegalStateException("Gagal unduh APK (HTTP $errCode)"))
            }
            val totalBytes = activeConn.contentLengthLong
            var downloaded = 0L
            activeConn.inputStream.use { input ->
                FileOutputStream(outFile).use { output ->
                    val buf = ByteArray(16 * 1024)
                    while (true) {
                        val read = input.read(buf)
                        if (read == -1) break
                        output.write(buf, 0, read)
                        downloaded += read
                        val frac = if (totalBytes > 0L) {
                            (downloaded.toFloat() / totalBytes.toFloat()).coerceIn(0f, 1f)
                        } else {
                            0f
                        }
                        onProgress(frac, downloaded, totalBytes)
                    }
                }
            }
            activeConn.disconnect()
            if (!outFile.exists() || outFile.length() < 100_000L) {
                return@withContext Result.failure(IllegalStateException("Berkas APK hasil unduhan tidak lengkap"))
            }
            Result.success(outFile)
        } catch (t: Throwable) {
            Result.failure(t)
        }
    }

    fun canInstallPackages(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.packageManager.canRequestPackageInstalls()
        } else {
            true
        }
    }

    fun buildUnknownSourcesIntent(context: Context): Intent {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES).apply {
                data = Uri.parse("package:${context.packageName}")
            }
        } else {
            Intent(Settings.ACTION_SECURITY_SETTINGS)
        }
    }

    fun buildInstallApkIntent(context: Context, apkFile: File): Intent {
        val uri = FileProvider.getUriForFile(
            context,
            "${BuildConfig.APPLICATION_ID}.fileprovider",
            apkFile
        )
        return Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
    }
}
