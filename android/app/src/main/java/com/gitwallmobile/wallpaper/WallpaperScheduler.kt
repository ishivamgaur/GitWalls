package com.gitwallmobile.wallpaper

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.concurrent.TimeUnit

/**
 * Background worker that triggers wallpaper regeneration.
 *
 * The actual rendering happens on the JS side — this worker sends
 * a headless JS task event. For the MVP, this module simply
 * schedules / cancels periodic work via WorkManager.
 */
class WallpaperUpdateWorker(
    context: Context,
    params: WorkerParameters,
) : Worker(context, params) {

    override fun doWork(): Result {
        // In a full implementation this would invoke a HeadlessJS task
        // to re-fetch GitHub data and re-render the wallpaper.
        // For now, the scheduling infrastructure is in place.
        return Result.success()
    }
}

/**
 * Native module that lets JS schedule or cancel periodic wallpaper updates.
 */
class WallpaperSchedulerModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "WallpaperScheduler"

    companion object {
        private const val WORK_NAME = "gitwall_auto_update"
    }

    /**
     * Schedule periodic wallpaper updates.
     *
     * @param intervalHours How often to refresh (minimum 1 hour, WorkManager enforces 15 min).
     */
    @ReactMethod
    fun scheduleAutoUpdate(intervalHours: Double, promise: Promise) {
        try {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .setRequiresBatteryNotLow(true)
                .build()

            val request = PeriodicWorkRequestBuilder<WallpaperUpdateWorker>(
                intervalHours.toLong(), TimeUnit.HOURS,
            )
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(reactApplicationContext)
                .enqueueUniquePeriodicWork(
                    WORK_NAME,
                    ExistingPeriodicWorkPolicy.UPDATE,
                    request,
                )

            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SCHEDULE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun cancelAutoUpdate(promise: Promise) {
        try {
            WorkManager.getInstance(reactApplicationContext)
                .cancelUniqueWork(WORK_NAME)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("CANCEL_ERROR", e.message, e)
        }
    }
}
