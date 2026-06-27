package com.gitwalls.wallpaper

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class WallpaperUpdateWorker(
    context: Context,
    params: WorkerParameters,
) : Worker(context, params) {

    override fun doWork(): Result {
        return try {
            val config = AutoWallpaperStore.readConfig(applicationContext)
                ?: return Result.failure()

            AutoWallpaperUpdater(applicationContext).update(config)
            Result.success()
        } catch (_: Exception) {
            Result.retry()
        }
    }
}

class WallpaperSchedulerModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "WallpaperScheduler"

    companion object {
        private const val PERIODIC_WORK_NAME = "gitwall_auto_update"
        private const val IMMEDIATE_WORK_NAME = "gitwall_auto_update_now"
        private const val MINIMUM_INTERVAL_HOURS = 1L
    }

    @ReactMethod
    fun saveAutoUpdateConfig(config: ReadableMap, promise: Promise) {
        try {
            AutoWallpaperStore.saveConfig(
                reactApplicationContext,
                JSONObject(config.toHashMap()).toString(),
            )
            promise.resolve(true)
        } catch (exception: Exception) {
            promise.reject("CONFIG_ERROR", exception.message, exception)
        }
    }

    @ReactMethod
    fun scheduleAutoUpdate(intervalHours: Double, config: ReadableMap, promise: Promise) {
        try {
            AutoWallpaperStore.saveConfig(
                reactApplicationContext,
                JSONObject(config.toHashMap()).toString(),
            )

            val constraints = updateConstraints()
            val interval = intervalHours.toLong().coerceAtLeast(MINIMUM_INTERVAL_HOURS)
            val periodicRequest = PeriodicWorkRequestBuilder<WallpaperUpdateWorker>(
                interval,
                TimeUnit.HOURS,
            )
                .setConstraints(constraints)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.MINUTES)
                .build()

            WorkManager.getInstance(reactApplicationContext)
                .enqueueUniquePeriodicWork(
                    PERIODIC_WORK_NAME,
                    ExistingPeriodicWorkPolicy.UPDATE,
                    periodicRequest,
                )

            enqueueImmediateUpdate(constraints)
            promise.resolve(true)
        } catch (exception: Exception) {
            promise.reject("SCHEDULE_ERROR", exception.message, exception)
        }
    }

    @ReactMethod
    fun runAutoUpdateNow(promise: Promise) {
        try {
            enqueueImmediateUpdate(updateConstraints())
            promise.resolve(true)
        } catch (exception: Exception) {
            promise.reject("UPDATE_ERROR", exception.message, exception)
        }
    }

    @ReactMethod
    fun cancelAutoUpdate(promise: Promise) {
        try {
            val workManager = WorkManager.getInstance(reactApplicationContext)
            workManager.cancelUniqueWork(PERIODIC_WORK_NAME)
            workManager.cancelUniqueWork(IMMEDIATE_WORK_NAME)
            promise.resolve(true)
        } catch (exception: Exception) {
            promise.reject("CANCEL_ERROR", exception.message, exception)
        }
    }

    private fun updateConstraints(): Constraints = Constraints.Builder()
        .setRequiredNetworkType(NetworkType.CONNECTED)
        .setRequiresBatteryNotLow(true)
        .build()

    private fun enqueueImmediateUpdate(constraints: Constraints) {
        val request = OneTimeWorkRequestBuilder<WallpaperUpdateWorker>()
            .setConstraints(constraints)
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.MINUTES)
            .build()

        WorkManager.getInstance(reactApplicationContext)
            .enqueueUniqueWork(
                IMMEDIATE_WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                request,
            )
    }
}
