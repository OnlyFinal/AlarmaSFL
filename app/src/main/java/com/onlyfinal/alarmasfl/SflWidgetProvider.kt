package com.onlyfinal.alarmasfl

import android.app.*
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.*
import android.graphics.*
import android.os.Build
import android.widget.RemoteViews
import org.json.JSONArray
import kotlin.math.max

class SflWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { update(context, manager, it) }
        try { SflWork.schedule(context) }
        catch (e: Exception) { android.util.Log.e("SflWidgetProvider", "Error al programar WorkManager", e) }
    }

    companion object {
        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            manager.getAppWidgetIds(ComponentName(context, SflWidgetProvider::class.java))
                .forEach { update(context, manager, it) }
        }

        private fun update(context: Context, manager: AppWidgetManager, id: Int) {
            val p = context.getSharedPreferences("sfl", Context.MODE_PRIVATE)
            val v = RemoteViews(context.packageName, R.layout.widget_sfl)
            val market = p.getString("source", "p2p") ?: "p2p"
            v.setTextViewText(R.id.market, if (market == "seq") "Sequence" else "Plaza (P2P)")
            val updated = p.getLong("updated", 0L)
            v.setTextViewText(R.id.updated, if (updated == 0L) "sin datos" else
                java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()).format(java.util.Date(updated)))
            val item = p.getString("widget_item", "Pepper") ?: "Pepper"
            setItem(context, v, p, market, item, p.getString("history_period", "24h") ?: "24h")
            v.setTextViewText(R.id.widget_error, p.getString("last_error", "") ?: "")
            val intent = Intent(context, MainActivity::class.java)
            val pi = PendingIntent.getActivity(context, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            v.setOnClickPendingIntent(R.id.widget_root, pi)
            manager.updateAppWidget(id, v)
        }

        private fun setItem(context: Context, v: RemoteViews, p: android.content.SharedPreferences,
                            market: String, name: String, period: String) {
            v.setTextViewText(R.id.item_name, name.uppercase())
            val key = SflData.priceKey(market, name)
            val price = p.getString(key, null)?.toDoubleOrNull()
                ?: p.getString("${name}_price", null)?.toDoubleOrNull()
            v.setTextViewText(R.id.item_price, price?.let { fmt(it) } ?: "--")

            val periodMs = when (period) {
                "1h" -> 60L * 60L * 1000L
                "6h" -> 6L * 60L * 60L * 1000L
                "7d" -> 7L * 24L * 60L * 60L * 1000L
                else -> 24L * 60L * 60L * 1000L
            }
            val now = System.currentTimeMillis()
            val historyRaw = p.getString(SflData.historyKey(market, name), null)
                ?: p.getString("${name}_history", "[]") ?: "[]"
            val history = try { JSONArray(historyRaw) } catch (_: Exception) { JSONArray() }
            val samples = (0 until history.length()).mapNotNull { i ->
                val sample = history.optJSONObject(i) ?: return@mapNotNull null
                val time = sample.optLong("t", 0L)
                val value = sample.optDouble("p", Double.NaN)
                if (time > 0L && value.isFinite() && now - time <= periodMs) time to value else null
            }.sortedBy { it.first }
            val points = samples.map { it.second }
            val change = if (points.size > 1 && points.first() > 0.0)
                (points.last() - points.first()) / points.first() * 100.0 else null

            val alarms = SflData.alarms(context)
            val targets = mutableListOf<Double>()
            var reachedBuy = false
            var reachedSell = false
            for (i in 0 until alarms.length()) {
                val alarm = alarms.optJSONObject(i) ?: continue
                if (!alarm.optBoolean("enabled", true) ||
                    !alarm.optString("crop").equals(name, true) ||
                    alarm.optString("market", "p2p") != market) continue
                val target = alarm.optDouble("target", Double.NaN)
                if (!target.isFinite()) continue
                targets.add(target)
                if (price != null && alarm.optString("kind") == "buy" && price <= target) reachedBuy = true
                if (price != null && alarm.optString("kind") == "sell" && price >= target) reachedSell = true
            }
            val changeText = change?.let { "Variación: ${if (it >= 0) "+" else ""}${"%.2f".format(it)}%" }
                ?: "Variación: sin datos suficientes"
            val rangeText = if (points.isEmpty()) "Aún no hay historial para este objeto."
                else "Mín. ${fmt(points.minOrNull()!!)}   ·   Máx. ${fmt(points.maxOrNull()!!)}"
            val alarmText = when {
                reachedBuy -> " · Objetivo de compra alcanzado"
                reachedSell -> " · Objetivo de venta alcanzado"
                else -> ""
            }
            v.setTextViewText(R.id.item_status, changeText + "\n" + rangeText + alarmText)
            v.setImageViewBitmap(R.id.item_chart, chart(points, Color.rgb(57, 112, 67), targets))
        }

        private fun fmt(x: Double) = if (x >= 100) "%.1f".format(x)
            else if (x >= 1) "%.3f".format(x) else "%.6f".format(x).trimEnd('0').trimEnd('.')

        private fun chart(points: List<Double>, color: Int, targets: List<Double>): Bitmap {
            val w = 480
            val h = 210
            val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(b)
            val left = 54f
            val right = w - 14f
            val top = 12f
            val bottom = h - 30f
            val grid = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.rgb(220, 215, 198)
                strokeWidth = 1.5f
            }
            val axis = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.rgb(113, 128, 107)
                strokeWidth = 2f
            }
            val text = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.rgb(113, 128, 107)
                textSize = 17f
                typeface = Typeface.create("sans-serif", Typeface.NORMAL)
            }
            for (i in 0..4) {
                val y = top + (bottom - top) * i / 4f
                c.drawLine(left, y, right, y, grid)
            }
            c.drawLine(left, top, left, bottom, axis)
            c.drawLine(left, bottom, right, bottom, axis)
            c.drawText("INICIO", left, h - 7f, text)
            val endLabel = "AHORA"
            c.drawText(endLabel, right - text.measureText(endLabel), h - 7f, text)
            if (points.isEmpty()) {
                val empty = "Sin historial"
                c.drawText(empty, (w - text.measureText(empty)) / 2f, (top + bottom) / 2f, text)
                return b
            }
            var lo = points.minOrNull()!!
            var hi = points.maxOrNull()!!
            if (lo == hi) {
                val pad = if (lo == 0.0) 0.000001 else kotlin.math.abs(lo) * 0.03
                lo -= pad
                hi += pad
            }
            val span = max(hi - lo, 0.000001)
            val targetPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.argb(145, 190, 112, 57)
                strokeWidth = 2f
                pathEffect = DashPathEffect(floatArrayOf(8f, 6f), 0f)
            }
            targets.distinct().forEach { target ->
                if (target in lo..hi) {
                    val y = bottom - ((target - lo) / span).toFloat() * (bottom - top)
                    c.drawLine(left, y, right, y, targetPaint)
                }
            }
            val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = color
                strokeWidth = 5f
                style = Paint.Style.STROKE
                strokeCap = Paint.Cap.ROUND
                strokeJoin = Paint.Join.ROUND
            }
            val path = Path()
            points.forEachIndexed { index, value ->
                val x = if (points.size == 1) (left + right) / 2f
                    else left + index.toFloat() / (points.size - 1) * (right - left)
                val y = bottom - ((value - lo) / span).toFloat() * (bottom - top)
                if (index == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
            c.drawPath(path, line)
            val lastY = bottom - ((points.last() - lo) / span).toFloat() * (bottom - top)
            c.drawCircle(right, lastY, 6f, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color })
            return b
        }

        fun notifyPrice(context: Context, name: String, kind: String, price: Double, alarmId: String = name) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (Build.VERSION.SDK_INT >= 26) manager.createNotificationChannel(
                NotificationChannel("sfl_alerts", "Alertas SFL", NotificationManager.IMPORTANCE_HIGH))
            val notification = androidx.core.app.NotificationCompat.Builder(context, "sfl_alerts")
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle((if (kind == "buy") "Comprar " else "Vender ") + name)
                .setContentText("Precio actual: ${fmt(price)}")
                .setAutoCancel(true).build()
            manager.notify(alarmId.hashCode(), notification)
        }
    }
}
