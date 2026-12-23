package com.onlyfinal.alarmasfl

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.View
import android.widget.*
import org.json.JSONArray
import org.json.JSONObject
import java.util.Date
import java.text.DateFormat
import java.util.Locale
import java.util.UUID
import kotlin.math.floor
import kotlin.math.max

/** Taller propio de granja. Conserva la granja original y guarda escenarios por separado. */
class FarmWorkshop(
    private val activity: Activity,
    private val farmProvider: () -> JSONObject?,
    private val p2pPrice: (String) -> Double?,
    private val saleFee: () -> Double?
) {
    private val prefs = activity.getSharedPreferences(SflData.PREFS, Context.MODE_PRIVATE)
    private val groups = listOf("Cultivos", "Frutas", "Recursos", "Invernadero", "Máquina", "Animales", "Miel", "Cebos", "Cueva", "Pesca", "Cocina", "Flores", "Mascotas", "Otros")
    private val seasons = listOf("Actual", "Primavera", "Verano", "Otoño", "Invierno", "Todas")
    private val weather = listOf("Día normal", "Frenesí de peces", "Cosecha abundante", "Lluvia con sol", "Lluvias intensas", "Migración de abejas", "Inundación", "Plaga de insectos", "Gran helada")
    private val boostTypes = listOf("Skill", "NFT / coleccionable", "Ropa", "Bud", "Fertilizante", "Edificio", "Santuario", "Clima")
    private var tab = "Mapa"
    private var inventoryMode = "Resumen"
    private var season = "Actual"

    private lateinit var mapPage: LinearLayout
    private lateinit var inventoryPage: LinearLayout
    private lateinit var progressPage: LinearLayout
    private lateinit var labPage: LinearLayout
    private lateinit var mapInfo: TextView
    private lateinit var mapLayers: TextView
    private lateinit var mapChart: WorkshopChart
    private lateinit var invTabs: LinearLayout
    private lateinit var invRows: LinearLayout
    private lateinit var recipeCard: LinearLayout
    private lateinit var recipeName: EditText
    private lateinit var recipeUnits: EditText
    private lateinit var recipeCost: EditText
    private lateinit var recipeResult: TextView
    private lateinit var factionInfo: TextView
    private lateinit var marksNow: EditText
    private lateinit var marksDay: EditText
    private lateinit var marksGoal: EditText
    private lateinit var marksDays: EditText
    private lateinit var ticketsNow: EditText
    private lateinit var ticketsWeek: EditText
    private lateinit var passPoints: EditText
    private lateinit var progressResult: TextView
    private lateinit var baselineRows: LinearLayout
    private lateinit var scenarioResult: TextView
    private lateinit var scenarioChart: WorkshopChart
    private lateinit var boostRows: LinearLayout
    private lateinit var seasonSpinner: Spinner
    private lateinit var boostType: Spinner
    private lateinit var boostGroup: Spinner
    private lateinit var boostSeason: Spinner
    private lateinit var weatherSpinner: Spinner
    private lateinit var boostName: EditText
    private lateinit var boostPercent: EditText
    private lateinit var boostAura: EditText
    private lateinit var boostUnits: EditText
    private lateinit var boostProduct: EditText
    private lateinit var boostCost: EditText
    private lateinit var boostDailyCost: EditText
    private lateinit var nodeResource: Spinner
    private lateinit var nodeMode: Spinner
    private lateinit var nodeCount: EditText
    private lateinit var nodeCost: EditText
    private lateinit var nodeExtra: EditText
    private lateinit var nodeResult: TextView
    private lateinit var shedSlots: EditText
    private lateinit var shedHours: EditText
    private lateinit var shedChance: EditText
    private lateinit var shedNormal: EditText
    private lateinit var shedPrime: EditText
    private lateinit var shedDailyCost: EditText
    private lateinit var shedInvestment: EditText
    private lateinit var shedResult: TextView
    private lateinit var restockMode: Spinner
    private lateinit var restockSplit: Spinner

    private data class InventoryItem(val name: String, val quantity: Double)
    private data class Boost(val id: String, val name: String, val type: String, val group: String,
        val season: String, val percent: Double, val aura: Double, val units: Double,
        val product: String, val cost: Double, val dailyCost: Double)

    fun buildPage(): View {
        season = pref("ws_season", "Actual")
        val scroll = ScrollView(activity)
        val root = column().apply {
            setPadding(dp(13), dp(13), dp(13), dp(25))
            setBackgroundColor(0xFFF1E8D7.toInt())
        }
        root.addView(label("TALLER DE GRANJA", 23f, 0xFF294B37.toInt(), true))
        root.addView(label("Mapa, inventario, progreso y simulaciones sin alterar tu granja.", 12f, 0xFF6D796C.toInt()))
        val tabs = LinearLayout(activity).apply { orientation = LinearLayout.HORIZONTAL }
        listOf("Mapa", "Inventario", "Progreso", "Laboratorio").forEach { name ->
            tabs.addView(button(name) { select(name) }, LinearLayout.LayoutParams(0, dp(43), 1f).apply { rightMargin = dp(4) })
        }
        root.addView(tabs, topMargin())
        val pageHost = column()
        mapPage = buildMap()
        inventoryPage = buildInventory()
        progressPage = buildProgress()
        labPage = buildLab()
        listOf(mapPage, inventoryPage, progressPage, labPage).forEach { pageHost.addView(it) }
        root.addView(pageHost, topMargin())
        scroll.addView(root)
        select(pref("ws_tab", "Mapa"))
        return scroll
    }

    fun refresh() {
        if (!::mapInfo.isInitialized) return
        updateMap()
        updateInventory()
        updateProgress()
        updateScenario()
    }

    private fun select(name: String) {
        tab = name
        prefs.edit().putString("ws_tab", name).apply()
        if (!::mapPage.isInitialized) return
        mapPage.visibility = if (name == "Mapa") View.VISIBLE else View.GONE
        inventoryPage.visibility = if (name == "Inventario") View.VISIBLE else View.GONE
        progressPage.visibility = if (name == "Progreso") View.VISIBLE else View.GONE
        labPage.visibility = if (name == "Laboratorio") View.VISIBLE else View.GONE
        when (name) {
            "Mapa" -> updateMap()
            "Inventario" -> updateInventory()
            "Progreso" -> updateProgress()
            "Laboratorio" -> updateScenario()
        }
    }

    private fun buildMap(): LinearLayout {
        val page = column()
        val summary = card("ESTADO DE LA ISLA", "Datos leídos del perfil que ya carga AlarmaSFL.")
        mapInfo = label("Conecta tu Farm ID para consultar los elementos.", 12f)
        summary.addView(mapInfo)
        mapChart = WorkshopChart(activity)
        summary.addView(mapChart, LinearLayout.LayoutParams(-1, dp(205)))
        summary.addView(label("Gráfica de cantidades por grupo; no simula coordenadas que la API no devuelve.", 10f, 0xFF788171.toInt()))
        page.addView(summary)
        val layers = card("CAPAS Y DETALLES", "Cultivos, frutas, flores, recursos, colmenas, trampas y edificios.")
        mapLayers = label("")
        layers.addView(mapLayers)
        page.addView(layers, topMargin())
        val rules = card("MECÁNICAS DE RECOLECCIÓN", "Reglas descritas en la referencia de mapa.")
        rules.addView(label(
            "• Los golpes críticos dependen del número de cosecha, no del nodo.\n" +
            "• Orden indicado: nodos listos, arriba-abajo y después izquierda-derecha.\n" +
            "• Colmena llena: enjambre +0,2 a cada cultivo polinizado.\n" +
            "• Tree Turnaround: rebrote instantáneo y cortes consecutivos.\n" +
            "• Tornado y Gran Helada pueden bloquear producción.\n" +
            "• Aging Shed / Astrolabe se prueban con datos editables en Laboratorio.\n" +
            "No se asignan golpes críticos individuales sin datos de posición y secuencia.",
            11f
        ))
        page.addView(rules, topMargin())
        return page
    }

    private fun buildInventory(): LinearLayout {
        val page = column()
        val c = card("INVENTARIO", "Valoración con cotizaciones P2P. Los objetos sin precio quedan separados.")
        invTabs = LinearLayout(activity).apply { orientation = LinearLayout.HORIZONTAL }
        listOf("Resumen", "Vender/guardar", "Cambios", "Recetas").forEach { mode ->
            invTabs.addView(button(mode, 10f) { inventoryMode = mode; updateInventory() },
                LinearLayout.LayoutParams(0, dp(40), 1f).apply { rightMargin = dp(3) })
        }
        c.addView(invTabs)
        invRows = column()
        c.addView(invRows)
        c.addView(button("Guardar foto del inventario") { saveSnapshot() })
        page.addView(c)
        recipeCard = card("CALCULADORA DE RECETAS", "La tabla completa de recetas no venía en el HTML. Introduce el coste total verificado.")
        recipeName = input(recipeCard, "Producto elaborado", "Nombre exacto del objeto")
        recipeUnits = input(recipeCard, "Unidades", "Cantidad", "1")
        recipeCost = input(recipeCard, "Coste total de ingredientes (FLOWER)", "Coste de producir/comprar")
        recipeResult = label("Introduce los datos para comparar coste y venta.")
        recipeCard.addView(recipeResult)
        recipeCard.addView(button("Calcular receta") { calculateRecipe() })
        page.addView(recipeCard, topMargin())
        return page
    }

    private fun buildProgress(): LinearLayout {
        val page = column()
        val faction = card("FACCIÓN Y MARKS", "Los campos no incluidos en el perfil se introducen manualmente.")
        factionInfo = label("")
        faction.addView(factionInfo)
        marksNow = input(faction, "Marks actuales", "Cantidad", pref("ws_marks"))
        marksDay = input(faction, "Marks por día estimadas", "Promedio", pref("ws_marks_day"))
        marksGoal = input(faction, "Objetivo de marks", "Coste del objeto/rango", pref("ws_marks_goal"))
        marksDays = input(faction, "Días disponibles", "Días", pref("ws_marks_days", "7"))
        progressResult = label("")
        faction.addView(progressResult)
        listOf(marksNow to "ws_marks", marksDay to "ws_marks_day", marksGoal to "ws_marks_goal", marksDays to "ws_marks_days").forEach { pair ->
            watch(pair.first) {
                prefs.edit().putString(pair.second, pair.first.text.toString()).apply()
                updateProgressResult()
            }
        }
        page.addView(faction)
        val chapter = card("CAPÍTULO Y PASE", "Seguimiento inicial de tickets y puntos; tareas y recompensas ausentes no se inventan.")
        ticketsNow = input(chapter, "Tickets actuales", "Cantidad", pref("ws_tickets"))
        ticketsWeek = input(chapter, "Tickets estimados esta semana", "Estimación", pref("ws_tickets_week"))
        passPoints = input(chapter, "Puntos actuales del pase", "Puntos", pref("ws_pass"))
        listOf(ticketsNow to "ws_tickets", ticketsWeek to "ws_tickets_week", passPoints to "ws_pass").forEach { pair ->
            watch(pair.first) {
                prefs.edit().putString(pair.second, pair.first.text.toString()).apply()
                updateProgressResult()
            }
        }
        chapter.addView(label("La salida de facción implica 42 días de espera descritos. Los minijuegos pueden dar marks, pero solo suman al score semanal cuando ya existe afiliación.", 10.5f, 0xFF778071.toInt()))
        page.addView(chapter, topMargin())
        return page
    }

    private fun buildLab(): LinearLayout {
        val page = column()
        val config = card("CONFIGURACIÓN DEL ESCENARIO", "Las pruebas se guardan en el dispositivo y nunca sobrescriben el perfil de granja.")
        seasonSpinner = spinner(seasons)
        seasonSpinner.setSelection(seasons.indexOf(season).coerceAtLeast(0))
        seasonSpinner.onItemSelectedListener = listener {
            season = seasonSpinner.selectedItem.toString()
            prefs.edit().putString("ws_season", season).apply()
            buildBaselines()
            updateScenario()
        }
        seasonSpinner.onItemSelectedListener = listener { prefs.edit().putString("ws_season", seasonSpinner.selectedItem.toString()).apply(); buildBaselines(); updateScenario() }
        config.addView(label("Estación"))
        config.addView(seasonSpinner)
        config.addView(CheckBox(activity).apply {
            text = "Aplicar cambios simulados"
            isChecked = prefs.getBoolean("ws_apply", true)
            setOnCheckedChangeListener { _, checked -> prefs.edit().putBoolean("ws_apply", checked).apply(); updateScenario() }
        })
        page.addView(config)

        val base = card("GANANCIA BASE / 24 H", "Introduce la ganancia neta real por grupo. Los boosts porcentuales se aplican sobre esta base.")
        baselineRows = column()
        base.addView(baselineRows)
        page.addView(base, topMargin())

        val improve = card("AÑADIR SKILL, NFT, ROPA, BUD O MEJORA", "Multiplicadores editables. Los efectos desconocidos quedan pendientes hasta verificarlos.")
        boostType = spinner(boostTypes)
        boostGroup = spinner(groups)
        boostSeason = spinner(seasons)
        weatherSpinner = spinner(weather)
        improve.addView(label("Tipo")); improve.addView(boostType)
        improve.addView(label("Grupo afectado")); improve.addView(boostGroup)
        improve.addView(label("Estación")); improve.addView(boostSeason)
        improve.addView(label("Evento meteorológico")); improve.addView(weatherSpinner)
        boostName = input(improve, "Nombre", "Skill / NFT / Bud")
        boostPercent = input(improve, "Boost porcentual", "%")
        boostAura = input(improve, "Multiplicador de aura", "1 = neutro", "1")
        boostUnits = input(improve, "Unidades extra por día", "Opcional")
        boostProduct = input(improve, "Producto extra", "Nombre exacto del activo P2P")
        boostCost = input(improve, "Coste inicial (FLOWER)", "Compra")
        boostDailyCost = input(improve, "Coste recurrente (FLOWER/día)", "Consumible")
        improve.addView(button("Añadir mejora") { addBoost() })
        page.addView(improve, topMargin())

        val result = card("RESULTADO Y ROI", "La gráfica compara base y escenario con los datos disponibles.")
        scenarioResult = label("")
        result.addView(scenarioResult)
        scenarioChart = WorkshopChart(activity)
        result.addView(scenarioChart, LinearLayout.LayoutParams(-1, dp(215)))
        boostRows = column()
        result.addView(boostRows)
        result.addView(button("Guardar desglose en Depuración") { auditScenario() })
        page.addView(result, topMargin())

        page.addView(buildNodeCard(), topMargin())
        page.addView(buildAgingCard(), topMargin())
        page.addView(buildRestockCard(), topMargin())
        buildBaselines()
        return page
    }

    private fun buildNodeCard(): LinearLayout {
        val c = card("NODOS Y UPGRADES", "4 T1 → 1 T2 (+0,5/cosecha); 4 T2 → 1 T3 (+2,5/cosecha), según la referencia.")
        nodeResource = spinner(listOf("Wood", "Stone", "Iron", "Gold", "Crimstone"))
        nodeMode = spinner(listOf("T1 → T2", "T2 → T3", "Compra manual"))
        c.addView(label("Recurso")); c.addView(nodeResource)
        c.addView(label("Operación")); c.addView(nodeMode)
        nodeCount = input(c, "Cantidad de nodos", "Cantidad", "1")
        nodeCost = input(c, "Inversión total equivalente (FLOWER)", "Coste total")
        nodeExtra = input(c, "Unidades extra al día (compra manual)", "Cantidad adicional")
        nodeResult = label("")
        c.addView(nodeResult)
        listOf(nodeCount, nodeCost, nodeExtra).forEach { watch(it) { updateNode() } }
        nodeResource.onItemSelectedListener = listener { updateNode() }
        nodeMode.onItemSelectedListener = listener { updateNode() }
        c.addView(button("Auditar nodos") { auditNode() })
        return c
    }

    private fun buildAgingCard(): LinearLayout {
        val c = card("AGING SHED · NORMAL / PRIME", "Calcula valor esperado con espacios, duración y probabilidad introducidos manualmente.")
        shedSlots = input(c, "Slots por tanda", "Espacios", "1")
        shedHours = input(c, "Duración de tanda (horas)", "Horas", "24")
        shedChance = input(c, "Probabilidad Prime (%)", "0–100")
        shedNormal = input(c, "Producto normal", "Nombre P2P")
        shedPrime = input(c, "Producto Prime", "Nombre P2P")
        shedDailyCost = input(c, "Coste de insumos/día (FLOWER)", "Sal e ingredientes")
        shedInvestment = input(c, "Inversión inicial (FLOWER)", "Construcción/mejora")
        shedResult = label("")
        c.addView(shedResult)
        listOf(shedSlots, shedHours, shedChance, shedNormal, shedPrime, shedDailyCost, shedInvestment).forEach { watch(it) { updateAging() } }
        c.addView(button("Auditar Aging Shed") { auditAging() })
        return c
    }

    private fun buildRestockCard(): LinearLayout {
        val c = card("RESTOCK CON GEMAS", "Las gemas se mantienen separadas de FLOWER.")
        restockMode = spinner(listOf("Sin restock", "Total", "Solo semillas", "Solo herramientas"))
        restockSplit = spinner(listOf("Por cultivo", "Compartido"))
        c.addView(label("Modo")); c.addView(restockMode)
        c.addView(label("Reparto de semillas")); c.addView(restockSplit)
        val info = label("")
        c.addView(info)
        fun sync() {
            val mode = restockMode.selectedItem.toString()
            val gems = when (mode) { "Total" -> 20; "Solo semillas" -> 15; "Solo herramientas" -> 10; else -> 0 }
            info.text = "Referencia: $gems gemas por restock. Reparto: " + restockSplit.selectedItem
            prefs.edit().putString("ws_restock_mode", mode).putString("ws_restock_split", restockSplit.selectedItem.toString()).apply()
        }
        restockMode.setSelection(listOf("Sin restock", "Total", "Solo semillas", "Solo herramientas").indexOf(pref("ws_restock_mode", "Sin restock")).coerceAtLeast(0))
        restockSplit.setSelection(if (pref("ws_restock_split", "Por cultivo") == "Compartido") 1 else 0)
        restockMode.onItemSelectedListener = listener { sync() }
        restockSplit.onItemSelectedListener = listener { sync() }
        sync()
        return c
    }

    private fun buildBaselines() {
        if (!::baselineRows.isInitialized) return
        baselineRows.removeAllViews()
        groups.forEach { group ->
            val field = input(baselineRows, "$group · FLOWER netos / 24 h", "Ganancia actual", pref(baselineKey(group)))
            watch(field) {
                prefs.edit().putString(baselineKey(group), field.text.toString()).apply()
                updateScenario()
            }
        }
    }

    private fun baseline(group: String): Double? = number(pref(baselineKey(group)))

    private fun baselineKey(group: String): String {
        val selected = if (pref("ws_season", "Actual") == "Actual") currentSeason() else pref("ws_season", "Actual")
        return "ws_base_" + slug(selected) + "_" + slug(group)
    }

    private fun addBoost() {
        val type = boostType.selectedItem.toString()
        val group = boostGroup.selectedItem.toString()
        val selectedSeason = boostSeason.selectedItem.toString()
        val name = boostName.text.toString().trim().ifBlank { if (type == "Clima") weatherSpinner.selectedItem.toString() else "" }
        if (name.isBlank()) { toast("Escribe el nombre de la mejora."); return }
        val pct = number(boostPercent.text.toString()) ?: 0.0
        val aura = (number(boostAura.text.toString()) ?: 1.0).coerceAtLeast(0.0)
        val units = number(boostUnits.text.toString()) ?: 0.0
        val product = boostProduct.text.toString().trim()
        val cost = number(boostCost.text.toString()) ?: 0.0
        val daily = number(boostDailyCost.text.toString()) ?: 0.0
        if (pct == 0.0 && units == 0.0 && daily == 0.0) { toast("Introduce un boost, unidades o coste recurrente."); return }
        val b = Boost(UUID.randomUUID().toString(), name, type, group, selectedSeason, pct, aura, units, product, cost, daily)
        saveBoosts(readBoosts() + b)
        val warnings = mutableListOf<String>()
        if (pct != 0.0 && baseline(group) == null) warnings += "Falta ganancia base diaria de $group."
        if (units != 0.0 && product.isBlank()) warnings += "Falta producto P2P."
        if (units != 0.0 && priceFor(product) == null) warnings += "Falta cotización P2P de $product."
        CalculationAuditStore.add(activity, "Laboratorio", "Mejora: $name",
            if (warnings.isEmpty()) "OK" else "INCOMPLETO",
            listOf("Tipo: $type", "Grupo: $group", "Estación: $selectedSeason", "Boost: $pct%", "Aura: x$aura", "Unidades/día: $units", "Producto: $product", "Coste inicial: $cost", "Coste diario: $daily"),
            listOf("Impacto porcentual = ganancia base × boost/100 × aura.", "Venta extra neta = unidades extra × precio P2P × (1 − comisión).", "Impacto diario = porcentaje + venta extra − coste recurrente.", "ROI = coste inicial ÷ impacto diario positivo."),
            "La mejora se guarda en el escenario, sin modificar la granja.", warnings)
        boostName.setText(""); boostPercent.setText(""); boostUnits.setText(""); boostProduct.setText(""); boostCost.setText(""); boostDailyCost.setText("")
        updateScenario()
    }

    private fun updateScenario() {
        if (!::scenarioResult.isInitialized) return
        val active = if (prefs.getBoolean("ws_apply", true)) readBoosts().filter { applies(it.season) } else emptyList()
        val points = mutableListOf<WorkshopChart.Point>()
        var baseTotal = 0.0
        var afterTotal = 0.0
        val pending = mutableListOf<String>()
        groups.forEach { group ->
            val base = baseline(group) ?: return@forEach
            val changes = active.filter { it.group == group }.mapNotNull { boostImpact(it).first }.sum()
            points += WorkshopChart.Point(group, base, base + changes)
            baseTotal += base
            afterTotal += base + changes
        }
        active.forEach {
            val result = boostImpact(it)
            if (result.first == null) pending += it.name + ": " + (result.second ?: "faltan datos")
        }
        scenarioResult.text = buildString {
            append("Estación: ").append(season).append(" · Aplicar pruebas: ")
                .append(if (prefs.getBoolean("ws_apply", true)) "sí" else "no")
            append("\nBase conocida: ").append(fmt(baseTotal)).append(" FLOWER/día")
            append("\nEscenario calculable: ").append(fmt(afterTotal)).append(" FLOWER/día")
            append("\nDiferencia: ").append(signed(afterTotal - baseTotal)).append(" FLOWER/día")
            if (points.isEmpty()) append("\nIntroduce bases netas por grupo para activar el cálculo porcentual.")
            if (pending.isEmpty()) append("\nSin cálculos pendientes en las mejoras activas.")
            else append("\nPendiente: ").append(pending.joinToString("; "))
            append("\nSolo se suman grupos con base introducida; no se tratan los datos ausentes como cero.")
        }
        scenarioChart.setPoints(points)
        boostRows.removeAllViews()
        readBoosts().forEach { b ->
            val outcome = boostImpact(b)
            val c = card(b.type + " · " + b.name,
                b.group + " · " + b.season + " · " + (outcome.first?.let { signed(it) + " FLOWER/día" } ?: (outcome.second ?: "pendiente")))
            c.addView(button("Quitar") {
                saveBoosts(readBoosts().filterNot { old -> old.id == b.id })
                updateScenario()
            })
            boostRows.addView(c, topMargin())
        }
        updateNode()
        updateAging()
    }

    private fun boostImpact(b: Boost): Pair<Double?, String?> {
        if (!applies(b.season)) return 0.0 to null
        val base = baseline(b.group)
        val percent = if (b.percent == 0.0) 0.0 else base?.times(b.percent / 100.0)?.times(b.aura)
        val fee = saleFee()
        val price = b.product.takeIf { it.isNotBlank() }?.let { priceFor(it) }
        val units = when {
            b.units == 0.0 -> 0.0
            price != null && fee != null -> b.units * price * (1 - fee)
            else -> null
        }
        val warning = when {
            b.percent != 0.0 && base == null -> "falta base diaria de " + b.group
            b.units != 0.0 && price == null -> "falta precio P2P de " + b.product
            b.units != 0.0 && fee == null -> "falta comisión de la granja"
            else -> null
        }
        val result = (percent ?: 0.0) + (units ?: 0.0) - b.dailyCost
        return if (warning == null) result to null else null to warning
    }

    private fun applies(value: String): Boolean {
        if (value == "Todas" || season == "Todas") return true
        val active = if (season == "Actual") currentSeason() else season
        return value == "Actual" || value.equals(active, true)
    }

    private fun updateNode() {
        if (!::nodeResult.isInitialized) return
        val resource = nodeResource.selectedItem.toString()
        val mode = nodeMode.selectedItemPosition
        val quantity = number(nodeCount.text.toString()) ?: 0.0
        val investment = number(nodeCost.text.toString())
        val bonus = if (mode == 0) 0.5 else if (mode == 1) 2.5 else 0.0
        val material = ProductionProfitability.materials.firstOrNull { it.name.equals(resource, true) }
        val cycles = material?.seconds?.let { floor(86400.0 / it).toInt() }
        val units = if (mode == 2) (number(nodeExtra.text.toString()) ?: 0.0) * quantity else (cycles ?: 0) * bonus * quantity
        val price = priceFor(resource)
        val fee = saleFee()
        val gain = if (price != null && fee != null) units * price * (1 - fee) else null
        val roi = if (investment != null && investment > 0 && gain != null && gain > 0) fmt(investment / gain) + " días" else "—"
        nodeResult.text = "Ciclos completos/24 h: " + (cycles?.toString() ?: "pendiente") +
            "\nProducción adicional = ciclos × nodos × bonus = " + fmt(units) + " unidades/día" +
            "\nP2P: " + (price?.let(::fmt) ?: "sin dato") +
            " · Ganancia neta: " + (gain?.let { fmt(it) + " FLOWER/día" } ?: "pendiente") +
            " · ROI: " + roi +
            "\nCoste de herramientas y precio creciente de Gunter deben comprobarse antes de usar el resultado."
    }

    private fun updateAging() {
        if (!::shedResult.isInitialized) return
        val slots = number(shedSlots.text.toString()) ?: 0.0
        val hours = number(shedHours.text.toString()) ?: 0.0
        val chance = ((number(shedChance.text.toString()) ?: 0.0) / 100.0).coerceIn(0.0, 1.0)
        val normal = shedNormal.text.toString().trim().takeIf { it.isNotBlank() }?.let { priceFor(it) }
        val prime = shedPrime.text.toString().trim().takeIf { it.isNotBlank() }?.let { priceFor(it) }
        val fee = saleFee()
        val costs = number(shedDailyCost.text.toString()) ?: 0.0
        val investment = number(shedInvestment.text.toString())
        val batches = if (hours > 0) floor(24.0 / hours) else 0.0
        val units = slots * batches
        val net = if (normal != null && prime != null && fee != null)
            units * (normal * (1 - chance) + prime * chance) * (1 - fee) - costs else null
        val roi = if (investment != null && investment > 0 && net != null && net > 0) fmt(investment / net) + " días" else "—"
        shedResult.text = "Tandas completas = floor(24 ÷ horas) = " + batches.toInt() +
            "\nUnidades esperadas = slots × tandas = " + fmt(units) +
            "\nValor esperado = normal × (1 − p) + Prime × p" +
            "\nNormal: " + (normal?.let(::fmt) ?: "sin P2P") + " · Prime: " + (prime?.let(::fmt) ?: "sin P2P") +
            " · Probabilidad: " + fmt(chance * 100) + "%" +
            "\nResultado neto: " + (net?.let { fmt(it) + " FLOWER/24 h" } ?: "pendiente") + " · ROI: " + roi +
            "\nProbabilidad, slots y duración son manuales hasta validar los umbrales reales."
    }

    private fun auditScenario() {
        val active = if (prefs.getBoolean("ws_apply", true)) readBoosts().filter { applies(it.season) } else emptyList()
        val steps = groups.mapNotNull { g -> baseline(g)?.let { "Base " + g + " = " + fmt(it) + " FLOWER netos/24 h." } }.toMutableList()
        val warnings = mutableListOf<String>()
        active.forEach { b ->
            steps += b.name + ": boost porcentual = base × " + b.percent + "% × aura " + b.aura +
                "; unidades = " + b.units + " × P2P; coste diario = " + b.dailyCost + "."
            val reason = boostImpact(b).second
            if (reason != null) warnings += b.name + ": " + reason
        }
        if (active.isEmpty()) warnings += "No hay cambios activos."
        CalculationAuditStore.add(activity, "Laboratorio", "Escenario " + season,
            if (warnings.isEmpty()) "OK" else "INCOMPLETO",
            listOf("Estación: " + season, "Mejoras activas: " + active.size), steps, scenarioResult.text.toString(), warnings)
        toast("Desglose guardado en Depuración.")
    }

    private fun auditNode() {
        CalculationAuditStore.add(activity, "Nodos", "Simulación " + nodeResource.selectedItem, "REVISAR",
            listOf("Recurso: " + nodeResource.selectedItem, "Operación: " + nodeMode.selectedItem, "Cantidad: " + nodeCount.text),
            nodeResult.text.toString().lines(), nodeResult.text.toString(),
            listOf("Verificar coste de herramientas, precio creciente de Gunter y valor de Sunstone."))
        toast("Auditoría guardada.")
    }

    private fun auditAging() {
        CalculationAuditStore.add(activity, "Aging Shed", "Rendimiento normal / Prime", "REVISAR",
            listOf("Slots: " + shedSlots.text, "Horas/tanda: " + shedHours.text, "Probabilidad Prime: " + shedChance.text),
            shedResult.text.toString().lines(), shedResult.text.toString(),
            listOf("Verificar slots, probabilidad, boosts de escultura, sal y reglas del Astrolabe."))
        toast("Auditoría guardada.")
    }

    private fun currentSeason(): String =
        farm()?.optJSONObject("season")?.optString("season")?.takeIf { it.isNotBlank() }
            ?.replaceFirstChar { it.uppercase(Locale.ROOT) } ?: "Actual"

    private fun farm(): JSONObject? {
        val response = farmProvider() ?: return null
        val data = response.optJSONObject("data") ?: response
        return data.optJSONObject("farm") ?: response.optJSONObject("farm") ?: data
    }

    private fun updateMap() {
        if (!::mapInfo.isInitialized) return
        val farm = farm()
        if (farm == null) {
            mapInfo.text = "No hay granja conectada."
            mapLayers.text = "Conecta tu Farm ID."
            mapChart.setPoints(emptyList())
            return
        }
        val island = farm.optJSONObject("island")?.optString("type").orEmpty().ifBlank { "no identificada" }
        val skills = farm.optJSONObject("bumpkin")?.optJSONObject("skills")?.length() ?: 0
        val gear = farm.optJSONObject("bumpkin")?.optJSONObject("equipped")?.length() ?: 0
        mapInfo.text = "Farm ID #" + pref("farm_id", "—") + " · Isla: " + island + " · Estación: " + currentSeason() +
            "\nSkills: " + skills + " · Equipo: " + gear
        val counts = linkedMapOf(
            "Cultivos" to count(farm.opt("crops")), "Frutas" to count(farm.opt("fruitPatches")),
            "Flores" to count(farm.optJSONObject("flowers")?.opt("flowerBeds")), "Árboles" to count(farm.opt("trees")),
            "Piedra" to count(farm.opt("stones")), "Hierro" to count(farm.opt("iron")),
            "Oro" to count(farm.opt("gold")), "Crimstone" to count(farm.opt("crimstones")),
            "Sunstone" to count(farm.opt("sunstones")), "Petróleo" to count(farm.opt("oilReserves")),
            "Colmenas" to count(farm.optJSONObject("beehives")?.opt("hives")), "Trampas" to count(farm.opt("waterTraps"))
        )
        val prod = counts["Cultivos"]!! + counts["Frutas"]!! + counts["Flores"]!!
        val res = counts["Árboles"]!! + counts["Piedra"]!! + counts["Hierro"]!! + counts["Oro"]!! + counts["Crimstone"]!! + counts["Sunstone"]!! + counts["Petróleo"]!!
        val infra = counts["Colmenas"]!! + counts["Trampas"]!!
        mapChart.setPoints(listOf(WorkshopChart.Point("Producción", prod.toDouble(), prod.toDouble()),
            WorkshopChart.Point("Recursos", res.toDouble(), res.toDouble()), WorkshopChart.Point("Infra", infra.toDouble(), infra.toDouble())))
        val out = counts.map { it.key + ": " + it.value + " registros" }.toMutableList()
        out += "Animales registrados: " + animalCount(farm)
        out += placement(farm, "crops", "crop", "Cultivos")
        out += placement(farm, "fruitPatches", "fruit", "Frutas")
        val flowerBeds = farm.optJSONObject("flowers")?.optJSONObject("flowerBeds")
        out += placementMap(flowerBeds, "flower", "Flores")
        out += resourceNodeLines(farm)
        out += "Coordenadas: " + if (hasCoordinates(farm)) "presentes en algunos registros" else "no incluidas en el perfil"
        out += "Esta vista agrupa datos; no dibuja posiciones que no devuelve la API."
        mapLayers.text = out.joinToString("\n")
    }

    private fun updateInventory() {
        if (!::invRows.isInitialized) return
        invRows.removeAllViews()
        for (i in 0 until invTabs.childCount) {
            val button = invTabs.getChildAt(i) as? Button ?: continue
            val selected = button.text.toString() == inventoryMode
            button.background = rounded(if (selected) 0xFF365C43.toInt() else 0xFFE4DBC9.toInt())
            button.setTextColor(if (selected) 0xFFFFF7E8.toInt() else 0xFF364938.toInt())
        }
        val items = inventory()
        when (inventoryMode) {
            "Resumen" -> {
                val values = items.mapNotNull { item -> priceFor(item.name)?.let { item.quantity * it } }
                invRows.addView(label("Objetos: " + items.size + " · Cotizados: " + values.size + " · Valor bruto: " + fmt(values.sum()) + " FLOWER", 12f, 0xFF294B37.toInt(), true))
                items.take(90).forEach { item ->
                    val value = priceFor(item.name)?.let { item.quantity * it }
                    invRows.addView(label(item.name + " × " + fmt(item.quantity) + " · " + (value?.let { fmt(it) + " FLOWER" } ?: "sin P2P"), 11f))
                }
            }
            "Vender/guardar" -> {
                invRows.addView(label("Compara venta P2P neta frente al coste propio de reposición.", 10.5f))
                items.take(60).forEach { item ->
                    val price = priceFor(item.name)
                    val fee = saleFee()
                    val net = if (price != null && fee != null) price * (1 - fee) else null
                    val own = number(pref(replacementKey(item.name)))
                    val decision = if (net == null) "Falta P2P/comisión" else if (own == null) "Falta coste propio" else if (net > own) "VENDER" else "GUARDAR"
                    val row = card(item.name + " × " + fmt(item.quantity),
                        "P2P neto: " + (net?.let(::fmt) ?: "—") + " · Reponer: " + (own?.let(::fmt) ?: "pendiente") + " · " + decision)
                    row.addView(button("Editar coste propio", 10f) { editReplacementCost(item.name) })
                    invRows.addView(row, topMargin())
                }
            }
            "Cambios" -> {
                val old = readSnapshot()
                if (old == null) invRows.addView(label("Guarda una foto inicial. En la próxima comparación aparecerán los cambios de cantidad.", 11f))
                else {
                    val new = items.associate { it.name to it.quantity }
                    invRows.addView(label("Referencia: " + prefs.getLong("ws_snapshot_at", 0L).let { if (it > 0) DateFormat.getDateTimeInstance().format(Date(it)) else "sin fecha" }, 10f))
                    (old.keys + new.keys).distinct().sorted().forEach { name ->
                        val delta = (new[name] ?: 0.0) - (old[name] ?: 0.0)
                        if (kotlin.math.abs(delta) > 0.000001) invRows.addView(label(name + " · " + (if (delta > 0) "+" else "") + fmt(delta), 11f))
                    }
                }
            }
            else -> invRows.addView(label("El catálogo completo de recetas no estaba en el HTML. Introduce el coste total y consulta la cotización P2P en la calculadora inferior.", 11f))
        }
        recipeCard.visibility = if (inventoryMode == "Recetas") View.VISIBLE else View.GONE
    }

    private fun updateProgress() {
        if (!::factionInfo.isInitialized) return
        val faction = farm()?.optJSONObject("faction")
        factionInfo.text = if (faction == null) "No se identifica una facción en el perfil." else
            "Facción: " + faction.optString("name").ifBlank { "sin nombre" } +
            "\nPuntos: " + (amount(faction.opt("points"))?.let(::fmt) ?: "sin dato") +
            " · Marks: " + (amount(faction.opt("marks"))?.let(::fmt) ?: "sin dato") +
            "\nMascota: " + (faction.optJSONObject("pet")?.optString("week") ?: "sin dato") +
            " · Cocina: " + (faction.optJSONObject("kitchen")?.optString("week") ?: "sin dato")
        updateProgressResult()
    }

    private fun updateProgressResult() {
        if (!::progressResult.isInitialized) return
        val now = number(marksNow.text.toString()) ?: 0.0
        val perDay = number(marksDay.text.toString()) ?: 0.0
        val goal = number(marksGoal.text.toString()) ?: 0.0
        val days = number(marksDays.text.toString()) ?: 0.0
        val estimate = now + perDay * days
        val tickets = (number(ticketsNow.text.toString()) ?: 0.0) + (number(ticketsWeek.text.toString()) ?: 0.0)
        val points = number(passPoints.text.toString()) ?: 0.0
        progressResult.text = "Proyección marks = actuales + marks/día × días\n" + fmt(now) + " + " + fmt(perDay) + " × " + fmt(days) + " = " + fmt(estimate) +
            (if (goal > 0) "\nObjetivo: " + fmt(goal) + " · " + if (estimate >= goal) "alcanzable" else "faltan " + fmt(goal - estimate) else "") +
            "\nTickets previstos: " + fmt(tickets) + " · Puntos del pase: " + fmt(points)
    }

    private fun calculateRecipe() {
        val name = recipeName.text.toString().trim()
        val units = number(recipeUnits.text.toString()) ?: 0.0
        val cost = number(recipeCost.text.toString())
        val price = if (name.isBlank()) null else priceFor(name)
        val fee = saleFee()
        val revenue = if (price != null && fee != null) units * price * (1 - fee) else null
        val profit = if (revenue != null && cost != null) revenue - cost else null
        recipeResult.text = "P2P/unidad: " + (price?.let(::fmt) ?: "sin precio") + " · Venta neta: " + (revenue?.let(::fmt) ?: "pendiente") +
            "\nCoste ingredientes: " + (cost?.let(::fmt) ?: "pendiente") + " · Resultado: " + (profit?.let { signed(it) + " FLOWER" } ?: "faltan datos")
        val warnings = mutableListOf<String>()
        if (price == null) warnings += "No existe precio P2P para " + name
        if (cost == null) warnings += "Falta coste de ingredientes"
        CalculationAuditStore.add(activity, "Inventario", "Receta manual: " + name,
            if (warnings.isEmpty()) "OK" else "INCOMPLETO",
            listOf("Producto: " + name, "Unidades: " + units, "P2P: " + (price ?: "sin dato"), "Coste: " + (cost ?: "sin dato")),
            listOf("Venta neta = unidades × precio P2P × (1 − comisión).", "Resultado = venta neta − coste de ingredientes."),
            recipeResult.text.toString(), warnings)
    }

    private fun inventory(): List<InventoryItem> {
        val obj = farm()?.optJSONObject("inventory") ?: return emptyList()
        val result = mutableListOf<InventoryItem>()
        val keys = obj.keys()
        while (keys.hasNext()) {
            val key = keys.next()
            val quantity = amount(obj.opt(key)) ?: continue
            if (quantity > 0) result += InventoryItem(key, quantity)
        }
        return result.sortedBy { it.name.lowercase(Locale.ROOT) }
    }

    private fun saveSnapshot() {
        val json = JSONObject()
        inventory().forEach { json.put(it.name, it.quantity) }
        prefs.edit().putString("ws_snapshot", json.toString()).putLong("ws_snapshot_at", System.currentTimeMillis()).apply()
        toast("Foto del inventario guardada.")
        updateInventory()
    }

    private fun readSnapshot(): Map<String, Double>? {
        val raw = prefs.getString("ws_snapshot", null) ?: return null
        val json = try { JSONObject(raw) } catch (_: Exception) { return null }
        val result = mutableMapOf<String, Double>()
        val keys = json.keys()
        while (keys.hasNext()) { val key = keys.next(); amount(json.opt(key))?.let { result[key] = it } }
        return result
    }

    private fun editReplacementCost(name: String) {
        val field = numEdit(pref(replacementKey(name)))
        AlertDialog.Builder(activity).setTitle("Coste propio: " + name)
            .setMessage("Introduce el coste real unitario de producir/reponer, en FLOWER. No se usa precio NPC.")
            .setView(field).setNegativeButton("Cancelar", null)
            .setPositiveButton("Guardar") { _, _ -> prefs.edit().putString(replacementKey(name), field.text.toString()).apply(); updateInventory() }.show()
    }
    private fun replacementKey(name: String) = "ws_replacement_" + slug(name)

    private fun saveBoosts(values: List<Boost>) {
        val array = JSONArray()
        values.forEach { b ->
            array.put(JSONObject().put("id", b.id).put("name", b.name).put("type", b.type).put("group", b.group).put("season", b.season)
                .put("percent", b.percent).put("aura", b.aura).put("units", b.units).put("product", b.product).put("cost", b.cost).put("dailyCost", b.dailyCost))
        }
        prefs.edit().putString("ws_boosts", array.toString()).apply()
    }

    private fun readBoosts(): List<Boost> {
        val array = try { JSONArray(prefs.getString("ws_boosts", "[]") ?: "[]") } catch (_: Exception) { JSONArray() }
        return buildList {
            for (i in 0 until array.length()) {
                val o = array.optJSONObject(i) ?: continue
                add(Boost(o.optString("id"), o.optString("name"), o.optString("type"), o.optString("group"), o.optString("season", "Todas"),
                    o.optDouble("percent"), o.optDouble("aura", 1.0), o.optDouble("units"), o.optString("product"), o.optDouble("cost"), o.optDouble("dailyCost")))
            }
        }
    }

    private fun count(value: Any?): Int = when (value) { is JSONObject -> value.length(); is JSONArray -> value.length(); else -> 0 }
    private fun amount(value: Any?): Double? = when (value) {
        is Number -> value.toDouble().takeIf { it.isFinite() }
        is String -> value.trim().replace(',', '.').toDoubleOrNull()?.takeIf { it.isFinite() }
        is JSONObject -> listOf("value", "amount", "quantity", "count", "balance", "level").firstNotNullOfOrNull { if (value.has(it)) amount(value.opt(it)) else null }
        else -> null
    }
    private fun animalCount(farm: JSONObject) = listOf("henHouse", "barn", "pigpen").sumOf { farm.optJSONObject(it)?.optJSONObject("animals")?.length() ?: 0 }
    private fun hasCoordinates(farm: JSONObject): Boolean = listOf("crops", "trees", "stones", "iron", "gold", "crimstones", "fruitPatches").any { key ->
        val map = farm.optJSONObject(key) ?: return@any false
        val keys = map.keys(); var found = false
        while (keys.hasNext() && !found) {
            val obj = map.optJSONObject(keys.next()) ?: continue
            found = obj.has("x") || obj.has("y") || obj.has("position") || obj.has("coordinates")
        }
        found
    }

    private fun placement(farm: JSONObject, key: String, nested: String, name: String): String =
        placementMap(farm.optJSONObject(key), nested, name)
    private fun placementMap(map: JSONObject?, nested: String, name: String): String {
        if (map == null) return name + ": sin datos"
        val totals = linkedMapOf<String, Int>()
        val keys = map.keys()
        while (keys.hasNext()) {
            val entry = map.optJSONObject(keys.next()) ?: continue
            val obj = entry.optJSONObject(nested) ?: entry
            val kind = obj.optString("name").ifBlank { obj.optString("type").ifBlank { "Sin identificar" } }
            totals[kind] = (totals[kind] ?: 0) + 1
        }
        if (totals.isEmpty()) return name + ": 0 registros"
        return name + ": " + totals.entries.sortedBy { it.key }.joinToString(", ") { it.key + " ×" + it.value }
    }
    private fun resourceNodeLines(farm: JSONObject): String {
        val pairs = listOf("Árboles" to "trees", "Piedra" to "stones", "Hierro" to "iron", "Oro" to "gold", "Crimstone" to "crimstones", "Sunstone" to "sunstones", "Petróleo" to "oilReserves")
        return pairs.mapNotNull { (name, key) ->
            val map = farm.optJSONObject(key) ?: return@mapNotNull null
            var active = 0
            val keys = map.keys()
            while (keys.hasNext()) {
                val node = map.optJSONObject(keys.next()) ?: continue
                if (node.opt("removedAt") == null || node.opt("removedAt") == JSONObject.NULL) active++
            }
            name + ": " + active + " activos"
        }.joinToString("\n")
    }

    private fun priceFor(name: String): Double? = p2pPrice.invoke(name)?.takeIf { it > 0 && it.isFinite() }
    private fun number(raw: String): Double? = raw.trim().replace(',', '.').toDoubleOrNull()?.takeIf { it.isFinite() }
    private fun fmt(value: Double) = String.format(Locale.US, "%.4f", value).trimEnd('0').trimEnd('.').ifBlank { "0" }
    private fun signed(value: Double) = (if (value >= 0) "+" else "") + fmt(value)
    private fun slug(value: String) = value.lowercase(Locale.ROOT).replace(Regex("[^a-z0-9]+"), "_").trim('_')
    private fun pref(key: String, fallback: String = "") = prefs.getString(key, fallback) ?: fallback
    private fun toast(message: String) = Toast.makeText(activity, message, Toast.LENGTH_LONG).show()
    private fun dp(value: Int) = (value * activity.resources.displayMetrics.density + 0.5f).toInt()
    private fun column() = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL }
    private fun topMargin() = LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(9) }
    private fun rounded(color: Int) = android.graphics.drawable.GradientDrawable().apply { setColor(color); cornerRadius = dp(11).toFloat(); setStroke(dp(1), 0xFFC3B493.toInt()) }
    private fun card(title: String, subtitle: String = ""): LinearLayout {
        val v = column().apply { setPadding(dp(12), dp(10), dp(12), dp(12)); background = rounded(0xFFFFFCF4.toInt()) }
        v.addView(label(title, 14f, 0xFF31553D.toInt(), true))
        if (subtitle.isNotBlank()) v.addView(label(subtitle, 10.5f, 0xFF747B6C.toInt()))
        return v
    }
    private fun label(value: String, size: Float = 12f, color: Int = 0xFF334638.toInt(), bold: Boolean = false) =
        TextView(activity).apply {
            text = value; textSize = size; setTextColor(color)
            if (bold) setTypeface(null, android.graphics.Typeface.BOLD)
            setPadding(0, dp(4), 0, dp(4))
        }
    private fun numEdit(initial: String = "") = EditText(activity).apply {
        inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL or InputType.TYPE_NUMBER_FLAG_SIGNED
        setSingleLine(true); textSize = 14f; setTextColor(0xFF263B2D.toInt()); setHintTextColor(0xFF8B927E.toInt())
        setPadding(dp(9), dp(5), dp(9), dp(5)); background = rounded(0xFFFFFCF4.toInt())
        if (initial.isNotBlank()) setText(initial)
    }
    private fun input(parent: LinearLayout, caption: String, hint: String, initial: String = ""): EditText {
        parent.addView(label(caption, 10.5f, 0xFF71806B.toInt(), true))
        val v = numEdit(initial).apply { this.hint = hint }
        parent.addView(v, LinearLayout.LayoutParams(-1, dp(40)).apply { bottomMargin = dp(5) })
        return v
    }
    private fun spinner(values: List<String>) = Spinner(activity).apply {
        adapter = ArrayAdapter(activity, android.R.layout.simple_spinner_dropdown_item, values)
        background = rounded(0xFFFFFCF4.toInt())
    }
    private fun button(title: String, size: Float = 11.5f, action: () -> Unit) = Button(activity).apply {
        text = title; textSize = size; isAllCaps = false; setTextColor(0xFFFFF7E7.toInt())
        background = rounded(0xFF47764A.toInt()); setOnClickListener { action() }
    }
    private fun watch(v: EditText, action: () -> Unit) {
        v.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) { action() }
            override fun afterTextChanged(s: Editable?) {}
        })
    }
    private fun listener(action: () -> Unit) = object : AdapterView.OnItemSelectedListener {
        override fun onNothingSelected(parent: AdapterView<*>?) {}
        override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) { action() }
    }
}

private class WorkshopChart(context: Context) : View(context) {
    data class Point(val name: String, val base: Double, val after: Double)
    private val a = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFB8A77E.toInt() }
    private val b = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF4D895A.toInt() }
    private val grid = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFE0D8C7.toInt(); strokeWidth = 1f }
    private val text = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF566857.toInt(); textSize = 11f }
    private var points: List<Point> = emptyList()
    fun setPoints(value: List<Point>) { points = value; invalidate() }
    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val left = 38f; val top = 20f; val bottom = height - 32f; val right = width - 10f
        if (points.isEmpty() || right <= left || bottom <= top) {
            canvas.drawText("Sin datos para graficar", left, height / 2f, text)
            return
        }
        val maximum = max(1.0, points.maxOf { max(it.base, it.after) })
        for (i in 0..3) {
            val y = top + (bottom - top) * i / 3f
            canvas.drawLine(left, y, right, y, grid)
        }
        val group = (right - left) / points.size
        val bar = (group * 0.22f).coerceAtLeast(4f)
        points.forEachIndexed { index, p ->
            val x = left + group * (index + 0.5f)
            val h1 = (bottom - top) * (p.base.coerceAtLeast(0.0) / maximum).toFloat()
            val h2 = (bottom - top) * (p.after.coerceAtLeast(0.0) / maximum).toFloat()
            canvas.drawRoundRect(RectF(x - bar - 1, bottom - h1, x - 1, bottom), 4f, 4f, a)
            canvas.drawRoundRect(RectF(x + 1, bottom - h2, x + bar + 1, bottom), 4f, 4f, b)
            val name = p.name.take(8)
            canvas.drawText(name, x - text.measureText(name) / 2, height - 9f, text)
        }
        canvas.drawRect(8f, 5f, 18f, 12f, a); canvas.drawText("Base", 22f, 12f, text)
        canvas.drawRect(70f, 5f, 80f, 12f, b); canvas.drawText("Prueba", 84f, 12f, text)
    }
}