package com.onlyfinal.alarmasfl

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.text.DateFormat
import java.util.Date
import java.util.UUID

/**
 * Registro persistente y legible de los cálculos ejecutados en la APK de prueba.
 *
 * Se guardan las entradas, las fórmulas/sustituciones, el resultado y las advertencias
 * para poder reproducir y depurar un cálculo sin depender de que la API siga igual.
 */
data class CalculationAuditEntry(
    val id: String,
    val module: String,
    val title: String,
    val createdAt: Long,
    val status: String,
    val inputs: List<String>,
    val steps: List<String>,
    val result: String,
    val warnings: List<String>
)

object CalculationAuditStore {
    private const val HISTORY_KEY = "calculation_audit_history"
    private const val MAX_ENTRIES = 150

    fun add(
        context: Context,
        module: String,
        title: String,
        status: String,
        inputs: List<String>,
        steps: List<String>,
        result: String,
        warnings: List<String> = emptyList()
    ): CalculationAuditEntry {
        val entry = CalculationAuditEntry(
            id = UUID.randomUUID().toString(),
            module = module,
            title = title,
            createdAt = System.currentTimeMillis(),
            status = status,
            inputs = inputs,
            steps = steps,
            result = result,
            warnings = warnings
        )

        val prefs = context.getSharedPreferences(SflData.PREFS, Context.MODE_PRIVATE)
        val old = try {
            JSONArray(prefs.getString(HISTORY_KEY, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        val updated = JSONArray()
        updated.put(toJson(entry))
        for (index in 0 until old.length()) {
            if (updated.length() >= MAX_ENTRIES) break
            val item = old.optJSONObject(index) ?: continue
            if (item.optString("id") != entry.id) updated.put(item)
        }
        prefs.edit().putString(HISTORY_KEY, updated.toString()).apply()
        return entry
    }

    fun entries(context: Context): List<CalculationAuditEntry> {
        val prefs = context.getSharedPreferences(SflData.PREFS, Context.MODE_PRIVATE)
        val raw = try {
            JSONArray(prefs.getString(HISTORY_KEY, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        return buildList {
            for (index in 0 until raw.length()) {
                val item = raw.optJSONObject(index) ?: continue
                add(fromJson(item))
            }
        }.sortedByDescending { it.createdAt }
    }

    fun clear(context: Context) {
        context.getSharedPreferences(SflData.PREFS, Context.MODE_PRIVATE)
            .edit().remove(HISTORY_KEY).apply()
    }

    fun format(entry: CalculationAuditEntry): String = buildString {
        append(entry.module).append(" · ").append(entry.title).append('\n')
        append(DateFormat.getDateTimeInstance().format(Date(entry.createdAt))).append('\n')
        append("Estado: ").append(entry.status).append("\n\n")

        if (entry.inputs.isNotEmpty()) {
            append("ENTRADAS\n")
            entry.inputs.forEach { append("• ").append(it).append('\n') }
            append('\n')
        }

        if (entry.steps.isNotEmpty()) {
            append("FÓRMULAS Y PASOS\n")
            entry.steps.forEachIndexed { index, step ->
                append(index + 1).append(") ").append(step).append("\n\n")
            }
        }

        append("RESULTADO\n").append(entry.result.ifBlank { "Sin resultado calculado." })
        if (entry.warnings.isNotEmpty()) {
            append("\n\nADVERTENCIAS / DATOS FALTANTES\n")
            entry.warnings.forEach { append("• ").append(it).append('\n') }
        }
    }

    private fun toJson(entry: CalculationAuditEntry) = JSONObject()
        .put("id", entry.id)
        .put("module", entry.module)
        .put("title", entry.title)
        .put("createdAt", entry.createdAt)
        .put("status", entry.status)
        .put("inputs", JSONArray(entry.inputs))
        .put("steps", JSONArray(entry.steps))
        .put("result", entry.result)
        .put("warnings", JSONArray(entry.warnings))

    private fun fromJson(json: JSONObject) = CalculationAuditEntry(
        id = json.optString("id"),
        module = json.optString("module", "Sin módulo"),
        title = json.optString("title", "Cálculo"),
        createdAt = json.optLong("createdAt", 0L),
        status = json.optString("status", "Sin estado"),
        inputs = jsonArrayToStrings(json.optJSONArray("inputs")),
        steps = jsonArrayToStrings(json.optJSONArray("steps")),
        result = json.optString("result", ""),
        warnings = jsonArrayToStrings(json.optJSONArray("warnings"))
    )

    private fun jsonArrayToStrings(array: JSONArray?): List<String> {
        if (array == null) return emptyList()
        return buildList {
            for (index in 0 until array.length()) {
                val value = array.optString(index).trim()
                if (value.isNotEmpty()) add(value)
            }
        }
    }
}
