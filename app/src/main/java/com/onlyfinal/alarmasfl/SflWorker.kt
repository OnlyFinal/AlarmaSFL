package com.onlyfinal.alarmasfl

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class SflWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val prefs = applicationContext.getSharedPreferences("sfl", Context.MODE_PRIVATE)
        try {
            val source = prefs.getString("source", "p2p") ?: "p2p"
            // Restaurar la ruta original que ya funcionaba: ambos mercados se
            // obtienen de sfl.world, con rutas alternativas solo si falla la directa.
            val prices = if (source == "p2p") {
                // Plaza se consulta desde nuestro Worker: evita que el teléfono
                // dependa de VPN/proxies y mantiene la API key fuera del APK.
                getPlazaPrices(prefs)
            } else {
                val json = getJson(prefs)
                val root = json.optJSONObject("data") ?: json
                val market = findObject(root, source)
                    ?: root.optJSONObject(source)
                    ?: throw IllegalStateException("No se encontró el mercado ${source.uppercase()}")
                linkedMapOf<String, Double>().also { collectPrices(market, it) }
            }
            if (prices.isEmpty() && source != "p2p") {
                throw IllegalStateException("La API no devolvió precios reconocibles para ${source.uppercase()}")
            }

            val now = System.currentTimeMillis()
            val editor = prefs.edit()
            val cropNames = JSONArray()
            val previousNames = try { JSONArray(prefs.getString(SflData.cropsKey(source), "[]") ?: "[]") }
                catch (_: Exception) { JSONArray() }
            val currentNames = prices.keys.map { it.lowercase(java.util.Locale.ROOT) }.toSet()
            for (index in 0 until previousNames.length()) {
                val previousName = previousNames.optString(index)
                if (previousName.isNotBlank() && previousName.lowercase(java.util.Locale.ROOT) !in currentNames) {
                    editor.remove(SflData.priceKey(source, previousName))
                }
            }
            prices.forEach { (crop, price) ->
                cropNames.put(crop)
                editor.putString(SflData.priceKey(source, crop), price.toString())
                val historyKey = SflData.historyKey(source, crop)
                val history = try { JSONArray(prefs.getString(historyKey, "[]") ?: "[]") } catch (_: Exception) { JSONArray() }
                val last = if (history.length() > 0) history.optJSONObject(history.length() - 1) else null
                if (last == null || last.optDouble("p", Double.NaN) != price || now - last.optLong("t") > 14 * 60 * 1000L) {
                    history.put(JSONObject().put("t", now).put("p", price))
                }
                while (history.length() > 3000) history.remove(0)
                editor.putString(historyKey, history.toString())

                // Mantener compatibilidad con la configuración e historial antiguos.
                if (crop.equals("Pepper", true) || crop.equals("Blueberry", true)) {
                    editor.putString("${crop}_price", price.toString())
                    val oldHistory = JSONArray(prefs.getString("${crop}_history", "[]") ?: "[]")
                    val oldLast = if (oldHistory.length() > 0) oldHistory.optJSONObject(oldHistory.length() - 1) else null
                    if (oldLast == null || oldLast.optDouble("p", Double.NaN) != price || now - oldLast.optLong("t") > 14 * 60 * 1000L) {
                        oldHistory.put(JSONObject().put("t", now).put("p", price))
                    }
                    while (oldHistory.length() > 3000) oldHistory.remove(0)
                    editor.putString("${crop}_history", oldHistory.toString())
                }
            }
            editor.putString(SflData.cropsKey(source), cropNames.toString())
                .putLong("updated", now).remove("last_error").apply()

            // En Plaza, la gráfica del widget se alimenta del historial central
            // de Cloudflare. Sequence conserva su historial local actual.
            if (source == "p2p") {
                syncPlazaWidgetHistory(prefs, prices)
            }

            checkAlarms(source, prices)
            SflWidgetProvider.updateAll(applicationContext)
            Result.success()
        } catch (e: Exception) {
            prefs.edit().putString("last_error", e.message ?: "Error de conexión").apply()
            SflWidgetProvider.updateAll(applicationContext)
            if (runAttemptCount < 3) Result.retry() else Result.failure()
        }
    }

    private fun getPlazaPrices(prefs: android.content.SharedPreferences): Map<String, Double> {
        try {
            syncWatchlist(prefs)
            prefs.edit().remove("watchlist_sync_error").apply()
        } catch (error: Exception) {
            prefs.edit().putString("watchlist_sync_error", error.message ?: "No se pudo sincronizar el seguimiento").apply()
        }

        var connection: HttpURLConnection? = null
        try {
            val endpoint = "https://alarmasfl.finalshadovv.workers.dev/v1/prices/current?refresh=unit-floor-v3"
            connection = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                connectTimeout = 18000
                readTimeout = 30000
                requestMethod = "GET"
                setRequestProperty("Accept", "application/json")
                setRequestProperty("User-Agent", "AlarmaSFL-Android/1.5.6")
                setRequestProperty("Connection", "close")
                setRequestProperty("Cache-Control", "no-cache")
            }
            val code = connection.responseCode
            if (code !in 200..299) throw IllegalStateException("API Plaza respondió HTTP $code")
            val response = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
            if (response.optString("market") != "p2p") throw IllegalStateException("La API devolvió un mercado distinto de Plaza")
            val referenceMetric = response.optString("reference_metric", "")
            if (referenceMetric != "resource floor per unit / latest completed sale in FLOWER") {
                invalidateLegacyP2pPrices(prefs)
                throw IllegalStateException("La referencia del servidor todavía no está verificada por unidad. Se ocultaron los precios antiguos para evitar cálculos incorrectos.")
            }
            val floorCalculationVersion = response.optInt("resource_floor_calculation_version", 0)
            if (floorCalculationVersion != 2) {
                invalidateLegacyP2pPrices(prefs)
                throw IllegalStateException("El servidor todavía no publica la versión verificada del cálculo de precios por unidad.")
            }
            if (prefs.getInt("p2p_floor_calculation_version", 0) != floorCalculationVersion) {
                invalidateLegacyP2pPrices(prefs)
            }
            prefs.edit()
                .putString("p2p_reference_metric", referenceMetric)
                .putInt("p2p_floor_calculation_version", floorCalculationVersion)
                .apply()
            val sourcePrices = response.optJSONObject("prices")
                ?: throw IllegalStateException("La API Plaza no contiene precios")
            val prices = linkedMapOf<String, Double>()
            val keys = sourcePrices.keys()
            while (keys.hasNext()) {
                val crop = keys.next()
                val price = sourcePrices.optDouble(crop, Double.NaN)
                if (crop.isNotBlank() && price.isFinite() && price > 0.0) prices[crop] = price
            }
            // El catálogo puede llegar antes que la primera venta del escaneo incremental.
            // En ese caso se conserva el catálogo y se espera a que haya precios verificados.
            return prices
        } finally {
            connection?.disconnect()
        }
    }


    private fun invalidateLegacyP2pPrices(prefs: android.content.SharedPreferences) {
        val previousNames = try {
            JSONArray(prefs.getString(SflData.cropsKey("p2p"), "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        val editor = prefs.edit()
        for (index in 0 until previousNames.length()) {
            val name = previousNames.optString(index).trim()
            if (name.isBlank()) continue
            editor.remove(SflData.priceKey("p2p", name))
            editor.remove(SflData.historyKey("p2p", name))
        }
        editor.remove(SflData.cropsKey("p2p"))
        editor.putString("p2p_reference_metric", "legacy-floor-invalidated")
        editor.apply()
    }

    private fun syncWatchlist(prefs: android.content.SharedPreferences) {
        val selected = prefs.getStringSet("marketplace_watchlist", emptySet()) ?: emptySet()
        val signature = selected.sorted().joinToString("|")
        val lastSyncAt = prefs.getLong("marketplace_watchlist_synced_at", 0L)
        val signatureUnchanged = prefs.getString("marketplace_watchlist_synced_signature", null) == signature
        // Refresh the server-side 30-day expiry weekly, not on every alarm poll.
        if (signatureUnchanged && System.currentTimeMillis() - lastSyncAt < 7L * 24L * 60L * 60L * 1000L) return

        val clientId = prefs.getString("marketplace_watchlist_client_id", null)
            ?: java.util.UUID.randomUUID().toString().also {
                prefs.edit().putString("marketplace_watchlist_client_id", it).apply()
            }
        val items = JSONArray()

        for (key in selected.sorted()) {
            val separator = key.lastIndexOf('-')
            if (separator <= 0 || separator >= key.length - 1) continue
            val rawCollection = key.substring(0, separator).lowercase(java.util.Locale.ROOT)
            val collection = if (rawCollection == "resources") "collectibles" else rawCollection
            val itemId = key.substring(separator + 1)
            if (collection !in setOf("collectibles", "wearables", "buds", "pets") ||
                !itemId.matches(Regex("[0-9]{1,12}"))) continue

            val normalizedKey = "$collection-$itemId"
            items.put(JSONObject()
                .put("key", normalizedKey)
                .put("collection", collection)
                .put("id", itemId))
        }

        val payload = JSONObject()
            .put("client_id", clientId)
            .put("items", items)
        var connection: HttpURLConnection? = null
        try {
            connection = (URL("https://alarmasfl.finalshadovv.workers.dev/v1/watchlist")
                .openConnection() as HttpURLConnection).apply {
                connectTimeout = 10000
                readTimeout = 12000
                requestMethod = "PUT"
                doOutput = true
                setRequestProperty("Accept", "application/json")
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
                setRequestProperty("User-Agent", "AlarmaSFL-Android/1.5.4")
                setRequestProperty("Connection", "close")
            }
            connection.outputStream.bufferedWriter(Charsets.UTF_8).use { it.write(payload.toString()) }
            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val responseText = stream?.bufferedReader()?.use { it.readText() } ?: ""
            if (code !in 200..299) {
                val detail = try { JSONObject(responseText).optString("error") } catch (_: Exception) { "" }
                throw IllegalStateException(detail.ifBlank { "No se pudo sincronizar el seguimiento (HTTP $code)" })
            }
            prefs.edit()
                .putString("marketplace_watchlist_synced_signature", signature)
                .putLong("marketplace_watchlist_synced_at", System.currentTimeMillis())
                .apply()
        } finally {
            connection?.disconnect()
        }
    }

    private fun syncPlazaWidgetHistory(prefs: android.content.SharedPreferences, prices: Map<String, Double>) {
        val selectedCrops = listOf(
            prefs.getString("widget_crop_1", "Pepper") ?: "Pepper",
            prefs.getString("widget_crop_2", "Blueberry") ?: "Blueberry"
        ).distinct()

        for (crop in selectedCrops) {
            if (prices.keys.none { it.equals(crop, true) }) continue
            var connection: HttpURLConnection? = null
            try {
                val encodedCrop = java.net.URLEncoder.encode(crop, "UTF-8")
                val endpoint = "https://alarmasfl.finalshadovv.workers.dev/v1/prices/history?crop=$encodedCrop&range=7d"
                connection = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 10000
                    readTimeout = 15000
                    requestMethod = "GET"
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36")
                    setRequestProperty("Connection", "close")
                    setRequestProperty("Cache-Control", "no-cache")
                }
                val code = connection.responseCode
                if (code !in 200..299) throw IllegalStateException("HTTP $code")
                val response = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
                if (response.optString("market") != "p2p") throw IllegalStateException("Mercado de historial inesperado")
                val points = response.optJSONArray("points") ?: JSONArray()
                val history = JSONArray()
                val cutoff = System.currentTimeMillis() - 7L * 24L * 60L * 60L * 1000L
                for (i in 0 until points.length()) {
                    val point = points.optJSONObject(i) ?: continue
                    val timestamp = point.optLong("t", 0L)
                    val price = point.optDouble("p", Double.NaN)
                    if (timestamp >= cutoff && price.isFinite() && price >= 0.0) {
                        history.put(JSONObject().put("t", timestamp).put("p", price))
                    }
                }
                if (history.length() > 0) {
                    prefs.edit().putString(SflData.historyKey("p2p", crop), history.toString()).apply()
                }
            } catch (_: Exception) {
                // Si el historial remoto falla, se conserva el historial local
                // recién actualizado; la consulta de precios y las alarmas siguen funcionando.
            } finally {
                connection?.disconnect()
            }
        }
    }

    private fun checkAlarms(market: String, prices: Map<String, Double>) {
        SflData.migrateLegacyAlarms(applicationContext)
        val all = SflData.alarms(applicationContext)
        var changed = false
        for (i in 0 until all.length()) {
            val alarm = all.optJSONObject(i) ?: continue
            if (!alarm.optBoolean("enabled", true) || !alarm.optString("market", "p2p").equals(market, true)) continue
            val crop = alarm.optString("crop")
            val price = prices.entries.firstOrNull { it.key.equals(crop, true) }?.value ?: continue
            val target = alarm.optDouble("target", Double.NaN)
            if (!target.isFinite()) continue
            val buy = alarm.optString("kind") == "buy"
            val reached = if (buy) price <= target else price >= target
            val armed = alarm.optBoolean("armed", true)
            if (reached && armed) {
                SflWidgetProvider.notifyPrice(applicationContext, crop, if (buy) "buy" else "sell", price, alarm.optString("id"))
                alarm.put("armed", false)
                changed = true
            } else if (!reached && !armed) {
                alarm.put("armed", true)
                changed = true
            }
        }
        if (changed) SflData.saveAlarms(applicationContext, all)
    }

    private fun getJson(prefs: android.content.SharedPreferences): JSONObject {
        val api = "https://sfl.world/api/v1/prices"
        val routes: List<(String) -> String> = listOf(
            { it },
            { "https://corsproxy.io/?url=" + java.net.URLEncoder.encode(it, "UTF-8") },
            { "https://api.allorigins.win/raw?url=" + java.net.URLEncoder.encode(it, "UTF-8") },
            { "https://api.codetabs.com/v1/proxy/?quest=" + java.net.URLEncoder.encode(it, "UTF-8") }
        )
        // La API oficial siempre se prueba primero. No dejar que una ruta
        // proxy guardada de una sesión anterior tenga prioridad sobre la conexión directa.
        val order = routes.indices.toList()
        val errors = mutableListOf<String>()
        for (index in order) {
            var connection: HttpURLConnection? = null
            try {
                connection = (URL(routes[index](api)).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 12000; readTimeout = 12000; requestMethod = "GET"
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("User-Agent", "AlarmaSFL-Android/1.0")
                }
                val code = connection.responseCode
                if (code !in 200..299) throw IllegalStateException("HTTP $code")
                val parsed = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
                prefs.edit().putInt("route", index).apply()
                return parsed
            } catch (e: Exception) {
                errors += "ruta $index: ${e.message ?: e.javaClass.simpleName}"
            } finally { connection?.disconnect() }
        }
        throw IllegalStateException(errors.joinToString(" | "))
    }

    private fun findObject(value: Any?, key: String, depth: Int = 0): JSONObject? {
        if (depth > 7) return null
        when (value) {
            is JSONObject -> {
                val keys = value.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    if (k.equals(key, true)) value.optJSONObject(k)?.let { return it }
                }
                val nested = value.keys()
                while (nested.hasNext()) findObject(value.opt(nested.next()), key, depth + 1)?.let { return it }
            }
            is JSONArray -> for (i in 0 until value.length()) findObject(value.opt(i), key, depth + 1)?.let { return it }
        }
        return null
    }

    private fun collectPrices(value: Any?, out: MutableMap<String, Double>, depth: Int = 0) {
        if (depth > 8) return
        when (value) {
            is JSONObject -> {
                val keys = value.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    val child = value.opt(key)
                    val price = toPrice(child)
                    if (price != null && price.isFinite() && price >= 0.0 &&
                        key.lowercase() !in setOf("price", "floor", "value", "min", "max", "updated", "timestamp")) {
                        out[key] = price
                    } else if (child is JSONObject || child is JSONArray) {
                        collectPrices(child, out, depth + 1)
                    }
                }
            }
            is JSONArray -> for (i in 0 until value.length()) collectPrices(value.opt(i), out, depth + 1)
        }
    }

    private fun toPrice(value: Any?, depth: Int = 0): Double? {
        if (depth > 4) return null
        return when (value) {
            is Number -> value.toDouble()
            is String -> value.trim().replace(',', '.').toDoubleOrNull()
            is JSONObject -> {
                for (key in listOf("price", "floor", "value", "min")) {
                    toPrice(value.opt(key), depth + 1)?.let { return it }
                }
                null
            }
            else -> null
        }
    }
}
