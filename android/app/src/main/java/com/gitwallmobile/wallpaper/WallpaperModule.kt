package com.gitwallmobile.wallpaper

import android.app.WallpaperManager
import android.graphics.BitmapFactory
import android.graphics.Rect
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream

/**
 * Native module that wraps Android's WallpaperManager to let
 * the JS layer set a generated PNG as the device wallpaper.
 *
 * Exposed methods:
 *   - setWallpaperFromBase64(base64, target) → Promise<boolean>
 *
 * `target` is one of "home", "lock", or "both".
 */
class WallpaperModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "WallpaperModule"

    @ReactMethod
    fun setWallpaperFromBase64(base64Data: String, target: String, promise: Promise) {
        try {
            val imageBytes = Base64.decode(base64Data, Base64.DEFAULT)
            val bitmap = BitmapFactory.decodeByteArray(imageBytes, 0, imageBytes.size)
                ?: throw Exception("Failed to decode image data")

            val manager = WallpaperManager.getInstance(reactApplicationContext)

            val flag = when (target) {
                "home" -> WallpaperManager.FLAG_SYSTEM
                "lock" -> WallpaperManager.FLAG_LOCK
                "both" -> WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK
                else -> WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK
            }

            val fullImageCrop = Rect(0, 0, bitmap.width, bitmap.height)
            manager.setBitmap(bitmap, fullImageCrop, true, flag)
            bitmap.recycle()

            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("WALLPAPER_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun saveWallpaperToFile(base64Data: String, fileName: String, promise: Promise) {
        try {
            val imageBytes = Base64.decode(base64Data, Base64.DEFAULT)
            val dir = File(reactApplicationContext.filesDir, "wallpapers")
            if (!dir.exists()) dir.mkdirs()

            val file = File(dir, fileName)
            FileOutputStream(file).use { it.write(imageBytes) }

            promise.resolve(file.absolutePath)
        } catch (e: Exception) {
            promise.reject("SAVE_ERROR", e.message, e)
        }
    }
}
