package com.gitwalls.wallpaper

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

data class AutoWallpaperConfig(
    val username: String,
    val accessToken: String?,
    val target: String,
    val accentColor: String,
    val backgroundColor: String,
    val gridColumns: Int,
    val showUsername: Boolean,
    val showStats: Boolean,
    val showProgress: Boolean,
    val showGrid: Boolean,
    val gridPositionY: Float,
    val cellBorderRadius: Float,
    val textScale: Float,
    val paddingX: Float,
) {
    companion object {
        fun fromJson(json: String): AutoWallpaperConfig {
            val value = JSONObject(json)
            val customization = value.getJSONObject("customization")

            return AutoWallpaperConfig(
                username = value.getString("username"),
                accessToken = value.optString("accessToken")
                    .takeIf { it.isNotBlank() && it != "null" },
                target = value.optString("target", "both"),
                accentColor = value.getString("accentColor"),
                backgroundColor = value.getString("backgroundColor"),
                gridColumns = value.optInt("gridColumns", 20),
                showUsername = customization.optBoolean("showUsername", true),
                showStats = customization.optBoolean("showStats", true),
                showProgress = customization.optBoolean("showProgress", true),
                showGrid = customization.optBoolean("showGrid", true),
                gridPositionY = customization.optDouble("gridPositionY", 0.5).toFloat(),
                cellBorderRadius = customization.optDouble("cellBorderRadius", 0.25).toFloat(),
                textScale = customization.optDouble("textScale", 1.0).toFloat(),
                paddingX = customization.optDouble("paddingX", 36.0).toFloat(),
            )
        }
    }
}

data class NativeContributionDay(
    val date: String,
    val count: Int,
    val level: Int,
)

data class NativeContributionData(
    val days: List<NativeContributionDay>,
    val totalContributions: Int,
    val currentStreak: Int,
    val longestStreak: Int,
)

object AutoWallpaperStore {
    private const val PREFERENCES = "gitwall_auto_wallpaper"
    private const val CONFIG_KEY = "config"
    private const val FINGERPRINT_KEY = "last_fingerprint"

    fun saveConfig(context: Context, json: String) {
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .edit()
            .putString(CONFIG_KEY, json)
            .apply()
    }

    fun readConfig(context: Context): AutoWallpaperConfig? {
        val json = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .getString(CONFIG_KEY, null)
            ?: return null

        return AutoWallpaperConfig.fromJson(json)
    }

    fun readFingerprint(context: Context): String? =
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .getString(FINGERPRINT_KEY, null)

    fun saveFingerprint(context: Context, value: String) {
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .edit()
            .putString(FINGERPRINT_KEY, value)
            .apply()
    }
}

class AutoWallpaperUpdater(private val context: Context) {
    private val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.US)

    companion object {
        private const val RENDERER_VERSION = 2
    }

    fun update(config: AutoWallpaperConfig) {
        val contributions = if (config.accessToken != null) {
            try {
                fetchGraphQlContributions(config.username, config.accessToken)
            } catch (_: Exception) {
                fetchPublicContributions(config.username)
            }
        } else {
            fetchPublicContributions(config.username)
        }

        val fingerprint = fingerprint(config, contributions)
        if (fingerprint == AutoWallpaperStore.readFingerprint(context)) {
            return
        }

        val bitmap = render(config, contributions)
        try {
            val flag = when (config.target) {
                "home" -> WallpaperManager.FLAG_SYSTEM
                "lock" -> WallpaperManager.FLAG_LOCK
                else -> WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK
            }
            val crop = Rect(0, 0, bitmap.width, bitmap.height)
            WallpaperManager.getInstance(context).setBitmap(bitmap, crop, true, flag)
            AutoWallpaperStore.saveFingerprint(context, fingerprint)
        } finally {
            bitmap.recycle()
        }
    }

    private fun fetchGraphQlContributions(
        username: String,
        accessToken: String,
    ): NativeContributionData {
        val query = """
            query(${ '$' }username: String!) {
              user(login: ${ '$' }username) {
                contributionsCollection {
                  contributionCalendar {
                    totalContributions
                    weeks {
                      contributionDays {
                        contributionCount
                        date
                        contributionLevel
                      }
                    }
                  }
                }
              }
            }
        """.trimIndent()
        val body = JSONObject()
            .put("query", query)
            .put("variables", JSONObject().put("username", username))

        val response = request(
            url = "https://api.github.com/graphql",
            method = "POST",
            headers = mapOf(
                "Authorization" to "Bearer $accessToken",
                "Content-Type" to "application/json",
            ),
            body = body.toString(),
        )
        val root = JSONObject(response)
        if (root.has("errors")) {
            throw IllegalStateException(root.getJSONArray("errors").getJSONObject(0).getString("message"))
        }

        val calendar = root.getJSONObject("data")
            .getJSONObject("user")
            .getJSONObject("contributionsCollection")
            .getJSONObject("contributionCalendar")
        val weeks = calendar.getJSONArray("weeks")
        val days = mutableListOf<NativeContributionDay>()
        for (weekIndex in 0 until weeks.length()) {
            val contributionDays = weeks.getJSONObject(weekIndex).getJSONArray("contributionDays")
            for (dayIndex in 0 until contributionDays.length()) {
                val day = contributionDays.getJSONObject(dayIndex)
                days += NativeContributionDay(
                    date = day.getString("date"),
                    count = day.getInt("contributionCount"),
                    level = graphQlLevel(day.getString("contributionLevel")),
                )
            }
        }
        return buildContributionData(days, calendar.getInt("totalContributions"))
    }

    private fun fetchPublicContributions(username: String): NativeContributionData {
        val response = request(
            url = "https://github.com/users/${java.net.URLEncoder.encode(username, "UTF-8")}/contributions",
            headers = mapOf(
                "Accept" to "text/html",
                "User-Agent" to "GitWall-Mobile/1.0",
            ),
        )
        val pattern = Regex(
            """<td\b([^>]*\bdata-date=\"\d{4}-\d{2}-\d{2}\"[^>]*)></td>\s*<tool-tip\b[^>]*>([\s\S]*?)</tool-tip>""",
        )
        val days = pattern.findAll(response).mapNotNull { match ->
            val attributes = match.groupValues[1]
            val tooltip = match.groupValues[2]
            val date = Regex("""\bdata-date=\"(\d{4}-\d{2}-\d{2})\"""")
                .find(attributes)?.groupValues?.get(1)
            val level = Regex("""\bdata-level=\"([0-4])\"""")
                .find(attributes)?.groupValues?.get(1)?.toIntOrNull()
            if (date == null || level == null) {
                null
            } else {
                val count = Regex("""([\d,]+)\s+contributions?""", RegexOption.IGNORE_CASE)
                    .find(tooltip)?.groupValues?.get(1)?.replace(",", "")?.toIntOrNull()
                    ?: approximateCount(level)
                NativeContributionDay(date, count, level)
            }
        }.sortedBy { it.date }.toList()

        if (days.isEmpty()) {
            throw IllegalStateException("GitHub returned no contribution calendar data")
        }
        return buildContributionData(days)
    }

    private fun request(
        url: String,
        method: String = "GET",
        headers: Map<String, String> = emptyMap(),
        body: String? = null,
    ): String {
        val connection = URL(url).openConnection() as HttpURLConnection
        return try {
            connection.requestMethod = method
            connection.connectTimeout = 20_000
            connection.readTimeout = 30_000
            headers.forEach { (key, value) -> connection.setRequestProperty(key, value) }
            if (body != null) {
                connection.doOutput = true
                connection.outputStream.bufferedWriter().use { it.write(body) }
            }
            if (connection.responseCode !in 200..299) {
                throw IllegalStateException("GitHub request failed: ${connection.responseCode}")
            }
            connection.inputStream.bufferedReader().use { it.readText() }
        } finally {
            connection.disconnect()
        }
    }

    private fun buildContributionData(
        days: List<NativeContributionDay>,
        totalContributions: Int = days.sumOf { it.count },
    ): NativeContributionData {
        val sorted = days.sortedBy { it.date }
        var longest = 0
        var current = 0
        sorted.forEach { day ->
            if (day.count > 0) {
                current += 1
                longest = max(longest, current)
            } else {
                current = 0
            }
        }

        val byDate = sorted.associateBy { it.date }
        val checkDate = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        if ((byDate[dateFormat.format(checkDate.time)]?.count ?: 0) == 0) {
            checkDate.add(Calendar.DAY_OF_YEAR, -1)
        }
        var streak = 0
        while ((byDate[dateFormat.format(checkDate.time)]?.count ?: 0) > 0) {
            streak += 1
            checkDate.add(Calendar.DAY_OF_YEAR, -1)
        }

        return NativeContributionData(sorted, totalContributions, streak, longest)
    }

    private fun render(
        config: AutoWallpaperConfig,
        contributions: NativeContributionData,
    ): Bitmap {
        val metrics = context.resources.displayMetrics
        val shortSide = min(metrics.widthPixels, metrics.heightPixels).coerceAtLeast(1)
        val longSide = max(metrics.widthPixels, metrics.heightPixels)
        val width = 1080
        val height = (width * (longSide.toFloat() / shortSide.toFloat())).toInt()
        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        canvas.drawColor(Color.parseColor(config.backgroundColor))

        val now = Calendar.getInstance()
        val year = now.get(Calendar.YEAR)
        val todayKey = dateFormat.format(now.time)
        val currentDay = now.get(Calendar.DAY_OF_YEAR)
        val totalDays = GregorianCalendar(year, Calendar.DECEMBER, 31).get(Calendar.DAY_OF_YEAR)
        val daysLeft = totalDays - currentDay
        val contributionsByDate = contributions.days.associateBy { it.date }
        val yearDays = mutableListOf<NativeContributionDay>()
        val date = GregorianCalendar(year, Calendar.JANUARY, 1)
        repeat(totalDays) {
            val key = dateFormat.format(date.time)
            yearDays += contributionsByDate[key] ?: NativeContributionDay(key, 0, 0)
            date.add(Calendar.DAY_OF_YEAR, 1)
        }

        val columns = config.gridColumns.coerceIn(4, 32)
        val padding = config.paddingX
        val availableWidth = width - padding * 2
        val gap = when {
            columns <= 8 -> 16f
            columns <= 16 -> 12f
            columns <= 24 -> 10f
            else -> 8f
        }
        val rows = ceil(yearDays.size.toFloat() / columns.toFloat()).toInt()
        val cellSize = max(8f, (availableWidth - gap * (columns - 1)) / columns)
        val gridWidth = columns * cellSize + (columns - 1) * gap
        val gridHeight = if (config.showGrid) rows * cellSize + (rows - 1) * gap else 0f
        val gridX = (width - gridWidth) / 2f
        val elementGap = 69f

        var totalContentHeight = 0f
        if (config.showUsername) totalContentHeight += 105f
        if (config.showGrid) {
            if (totalContentHeight > 0) totalContentHeight += elementGap
            totalContentHeight += gridHeight
        }
        if (config.showProgress) {
            if (totalContentHeight > 0) totalContentHeight += elementGap
            totalContentHeight += 50f
        }
        if (config.showStats) {
            if (totalContentHeight > 0) totalContentHeight += elementGap
            totalContentHeight += 102f
        }

        val paddingY = 173f
        val verticalSpace = max(0f, height - paddingY * 2 - totalContentHeight)
        var currentY = paddingY + verticalSpace * config.gridPositionY.coerceIn(0f, 1f)
        val accent = Color.parseColor(config.accentColor)

        if (config.showUsername) {
            currentY += 35f
            drawCenteredText(canvas, "$year GITHUB ACTIVITY", currentY, accent, 35f * config.textScale, true)
            currentY += 70f
            drawCenteredText(canvas, "@${config.username}", currentY, Color.parseColor("#F4FFF8"), 70f * config.textScale, true)
        }

        if (config.showGrid) {
            if (config.showUsername) currentY += elementGap
            val radius = cellSize * config.cellBorderRadius.coerceIn(0f, 0.5f)
            yearDays.forEachIndexed { index, day ->
                val column = index % columns
                val row = index / columns
                val x = gridX + column * (cellSize + gap)
                val y = currentY + row * (cellSize + gap)
                val isToday = day.date == todayKey
                val isFuture = day.date > todayKey
                val color = contributionColor(accent, day.level, isFuture)
                if (isToday) {
                    val borderPaint = fillPaint(Color.parseColor("#F87171"))
                    canvas.drawRoundRect(x, y, x + cellSize, y + cellSize, radius, radius, borderPaint)
                }
                val inset = if (isToday) max(3f, cellSize * 0.12f) else 0f
                canvas.drawRoundRect(
                    x + inset,
                    y + inset,
                    x + cellSize - inset,
                    y + cellSize - inset,
                    max(0f, radius - inset),
                    max(0f, radius - inset),
                    fillPaint(color),
                )
            }
            currentY += gridHeight
        }

        if (config.showProgress) {
            if (config.showUsername || config.showGrid) currentY += elementGap
            currentY += 40f
            val progressStrong = if (daysLeft == 0) totalDays.toString() else daysLeft.toString()
            val progressLabel = if (daysLeft == 0) " year complete" else " days left"
            val progressMuted = " · Day $currentDay of $totalDays"
            val progressTextSize = 40f * config.textScale
            val strongPaint = textPaint(accent, progressTextSize, Typeface.BOLD)
            val labelPaint = textPaint(accent, progressTextSize, Typeface.BOLD)
            val mutedPaint = textPaint(Color.parseColor("#6D8175"), progressTextSize, Typeface.NORMAL)
            val progressWidth = strongPaint.measureText(progressStrong) +
                labelPaint.measureText(progressLabel) +
                mutedPaint.measureText(progressMuted)
            var progressX = (width - progressWidth) / 2f

            canvas.drawText(progressStrong, progressX, currentY, strongPaint)
            progressX += strongPaint.measureText(progressStrong)
            canvas.drawText(progressLabel, progressX, currentY, labelPaint)
            progressX += labelPaint.measureText(progressLabel)
            canvas.drawText(progressMuted, progressX, currentY, mutedPaint)
            currentY += 10f
        }

        if (config.showStats) {
            if (config.showUsername || config.showGrid || config.showProgress) currentY += elementGap
            currentY += 60f
            val stats = listOf(
                contributions.totalContributions.toString() to "CONTRIBUTIONS",
                "${contributions.currentStreak}d" to "CURRENT STREAK",
                "${contributions.longestStreak}d" to "LONGEST STREAK",
            )
            stats.forEachIndexed { index, stat ->
                val centerX = width * ((index + 0.5f) / stats.size)
                drawCenteredText(canvas, stat.first, currentY, Color.parseColor("#F4FFF8"), 60f * config.textScale, true, centerX)
                drawCenteredText(canvas, stat.second, currentY + 42f, Color.parseColor("#6D8175"), 30f * config.textScale, true, centerX)
            }
        }

        return bitmap
    }

    private fun drawCenteredText(
        canvas: Canvas,
        text: String,
        baseline: Float,
        color: Int,
        size: Float,
        bold: Boolean,
        centerX: Float = canvas.width / 2f,
    ) {
        val paint = textPaint(
            color,
            size,
            if (bold) Typeface.BOLD else Typeface.NORMAL,
        )
        canvas.drawText(text, centerX - paint.measureText(text) / 2f, baseline, paint)
    }

    private fun textPaint(color: Int, size: Float, weight: Int) =
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = color
            textSize = size
            typeface = Typeface.create("sans-serif", weight)
        }

    private fun fillPaint(color: Int) = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        this.color = color
    }

    private fun contributionColor(accent: Int, level: Int, isFuture: Boolean): Int {
        if (level == 0) {
            return if (isFuture) Color.argb(14, 255, 255, 255) else Color.argb(41, 255, 255, 255)
        }
        val alpha = when (level.coerceIn(1, 4)) {
            1 -> 82
            2 -> 138
            3 -> 194
            else -> 255
        }
        return Color.argb(alpha, Color.red(accent), Color.green(accent), Color.blue(accent))
    }

    private fun fingerprint(
        config: AutoWallpaperConfig,
        contributions: NativeContributionData,
    ): String {
        val today = dateFormat.format(Calendar.getInstance().time)
        val raw = buildString {
            append(RENDERER_VERSION)
            append('|')
            append(config.toString())
            append('|')
            append(today)
            contributions.days.forEach { append('|').append(it.date).append(':').append(it.count).append(':').append(it.level) }
        }
        return MessageDigest.getInstance("SHA-256")
            .digest(raw.toByteArray())
            .joinToString("") { "%02x".format(it) }
    }

    private fun graphQlLevel(level: String): Int = when (level) {
        "FIRST_QUARTILE" -> 1
        "SECOND_QUARTILE" -> 2
        "THIRD_QUARTILE" -> 3
        "FOURTH_QUARTILE" -> 4
        else -> 0
    }

    private fun approximateCount(level: Int): Int = when (level) {
        1 -> 1
        2 -> 3
        3 -> 6
        4 -> 10
        else -> 0
    }
}
