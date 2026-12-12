package com.nawakai.fsw

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

class NawakSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val prefs = applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        var latestTag = prefs.getString(KEY_LATEST_TAG, "") ?: ""

        try {
            val conn = (URL(GITHUB_RELEASES_URL).openConnection() as HttpURLConnection).apply {
                connectTimeout = 3500
                readTimeout = 3500
                requestMethod = "GET"
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("User-Agent", "NawakAi-Android17-Worker")
            }
            conn.connect()
            if (conn.responseCode in 200..299) {
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                val tagMatch = Regex("\"tag_name\"\\s*:\\s*\"([^\"]+)\"").find(body)
                if (tagMatch != null) {
                    latestTag = tagMatch.groupValues[1]
                }
            }
            conn.disconnect()
        } catch (_: Exception) {
            // Offline or throttled: still update local routing engine cache timestamp cleanly
        }

        prefs.edit()
            .putLong(KEY_LAST_SYNC_MS, System.currentTimeMillis())
            .putString(KEY_OMNIROUTE_AGENT, "agent-itsmefsw")
            .putInt(KEY_MCP_TOOL_COUNT, 25)
            .putInt(KEY_PALETTE_COUNT, 13)
            .putString(KEY_LATEST_TAG, latestTag)
            .apply()

        Result.success()
    }

    companion object {
        const val WORK_NAME = "nawakai_omniroute_periodic_sync"
        const val WORK_TAG = "nawakai_omniroute_sync"
        private const val PREFS_NAME = "nawakai_engine_sync"
        private const val KEY_LAST_SYNC_MS = "last_sync_ms"
        private const val KEY_OMNIROUTE_AGENT = "omniroute_agent"
        private const val KEY_MCP_TOOL_COUNT = "mcp_tool_count"
        private const val KEY_PALETTE_COUNT = "palette_count"
        private const val KEY_LATEST_TAG = "latest_tag"
        private const val GITHUB_RELEASES_URL =
            "https://api.github.com/repos/itsmeferry/NawakAi/releases/latest"

        fun enqueuePeriodic(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .setRequiresBatteryNotLow(true)
                .build()

            val periodicRequest = PeriodicWorkRequestBuilder<NawakSyncWorker>(
                6,
                TimeUnit.HOURS
            )
                .setConstraints(constraints)
                .addTag(WORK_TAG)
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                periodicRequest
            )
        }

        fun enqueueImmediate(context: Context) {
            val request = OneTimeWorkRequestBuilder<NawakSyncWorker>()
                .addTag(WORK_TAG)
                .build()
            WorkManager.getInstance(context).enqueue(request)
        }
    }
}
