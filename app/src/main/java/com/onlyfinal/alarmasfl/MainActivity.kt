package com.onlyfinal.alarmasfl

import android.Manifest
import android.app.Activity
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.content.Context
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.*
import androidx.core.app.ActivityCompat
import org.json.JSONArray

class MainActivity : Activity() {
    private val prefs by lazy { getSharedPreferences("sfl", Context.MODE_PRIVATE) }
    private lateinit var source: Spinner
    private lateinit var cropForAlarm: Spinner
    private lateinit var alarmBuy: EditText
    private lateinit var alarmSell: EditText
    private lateinit var alarmList: LinearLayout
    private lateinit var widgetItem: Spinner
    private lateinit var historyPeriod: Spinner
    private lateinit var updateLabel: TextView
    private lateinit var errorLabel: TextView
    private var crops: List<String> = listOf("Pepper", "Blueberry")
    private var updatingMarket = false
    private var marketRenderedUpdatedAt = 0L
    private var widgetOptionsLastSignature = ""
    private lateinit var marketList: ListView
    private lateinit var marketEmptyView: TextView
    private lateinit var marketSearch: EditText
    private lateinit var marketWatchSummary: TextView
    private lateinit var farmIdInput: EditText
    private lateinit var farmStatusLabel: TextView
    private lateinit var farmSummaryLabel: TextView
    private lateinit var homeFarmSummary: TextView
    private lateinit var homeFarmIdInput: EditText
    private lateinit var homeFarmAssets: LinearLayout
    private lateinit var farmAssets: LinearLayout
    private lateinit var materialProfitSummary: TextView
    private lateinit var cropGrowthSummary: TextView
    private lateinit var calculationAuditStatus: TextView
    private lateinit var homeBumpkinImage: ImageView
    private lateinit var farmBumpkinImage: ImageView
    private val marketCategoryButtons = mutableMapOf<String, Button>()
    private var selectedMarketCategory = MarketCategory.CROP.title
    private var selectedSectionIndex = 0
    private val marketSearchHandler = Handler(Looper.getMainLooper())
    private var pendingMarketSearch: Runnable? = null
    @Volatile private var marketCatalogLoading = false
    private var marketCatalogLastCheckAt = 0L
    private var marketPriceRefreshRequestedAt = 0L
    private var switchTab: ((Int) -> Unit)? = null
    private lateinit var animalProfitabilityContainer: LinearLayout
    private lateinit var skillsNftContainer: LinearLayout
    private lateinit var farmWorkshop: FarmWorkshop
    private var selectedAnimalIndex = 0
    private lateinit var cropTableContainer: LinearLayout
    private lateinit var materialTableContainer: LinearLayout
    private data class SortableTableRow(val cells: List<String>, val sortValues: List<Double?>, val imageUrls: Map<Int, String> = emptyMap())
    private var materialTableSortColumn = 9
    private var materialTableDescending = true
    private var cropTableSortColumn = 7
    private var cropTableDescending = true
    private var animalTableSortColumn = 11
    private var animalTableDescending = true

    private val periodLabels = listOf("1 hora", "6 horas", "24 horas", "7 días")
    private val periodKeys = listOf("1h", "6h", "24h", "7d")

    // Datos de referencia enviados por el usuario para la rentabilidad de materiales.
    // El coste de compra P2P y el coste de recolección se mantienen separados.
    private data class MaterialProfitReference(
        val name: String,
        val marketName: String,
        val referencePrice: Double,
        val timeSeconds: Int,
        val multiplier: Double,
        val nodes: Int,
        val p2pCost: Double,
        val stock: Int,
        val toolName: String,
        val toolCoinCost: Int
    )

    private data class CropGrowthReference(val name: String, val tier: String, val timeSeconds: Int, val availability: String = "Disponible")

    private val cropGrowthReferences = listOf(
        CropGrowthReference("Potato", "B", 300), CropGrowthReference("Pumpkin", "B", 1800),
        CropGrowthReference("Rhubarb", "B", 600), CropGrowthReference("Sunflower", "B", 60), CropGrowthReference("Zucchini", "B", 1800),
        CropGrowthReference("Beetroot", "M", 14400), CropGrowthReference("Broccoli", "M", 7200),
        CropGrowthReference("Cabbage", "M", 7200), CropGrowthReference("Carrot", "M", 3600),
        CropGrowthReference("Cauliflower", "M", 28800), CropGrowthReference("Pepper", "M", 14400),
        CropGrowthReference("Soybean", "M", 10800), CropGrowthReference("Yam", "M", 3600),
        CropGrowthReference("Parsnip", "M", 43200), CropGrowthReference("Saltwort", "M", 43200, "No disponible"),
        CropGrowthReference("Artichoke", "A", 129600), CropGrowthReference("Barley", "A", 172800),
        CropGrowthReference("Corn", "A", 72000), CropGrowthReference("Crystal Leaf", "A", 86400, "No disponible"),
        CropGrowthReference("Eggplant", "A", 57600), CropGrowthReference("Kale", "A", 129600),
        CropGrowthReference("Onion", "A", 72000), CropGrowthReference("Radish", "A", 86400),
        CropGrowthReference("Turnip", "A", 86400), CropGrowthReference("Wheat", "A", 86400),
        CropGrowthReference("Grape", "I", 43200, "Invernadero"), CropGrowthReference("Olive", "I", 158400, "Invernadero"), CropGrowthReference("Rice", "I", 115200, "Invernadero")
    )

    private data class ToolReference(
        val name: String,
        val coinCost: Int,
        val extraMaterials: String,
        val stock: Int,
        val dailyRestock: Int,
        val gathers: String
    )

    private val toolReferences = listOf(
        ToolReference("Axe", 20, "Ninguno", 200, 50, "Madera"),
        ToolReference("Pickaxe", 20, "3 madera", 60, 15, "Piedra"),
        ToolReference("Stone Pickaxe", 20, "3 madera + 5 piedra", 20, 5, "Hierro"),
        ToolReference("Iron Pickaxe", 80, "3 madera + 5 hierro", 5, 1, "Oro"),
        ToolReference("Gold Pickaxe", 100, "3 madera + 3 oro", 5, 0, "Crimstone y Sunstone"),
        ToolReference("Oil Drill", 100, "20 madera + 9 hierro + 10 cuero", 5, 0, "Petróleo")
    )

    private val materialProfitReferences = listOf(
        MaterialProfitReference("Madera", "Wood", 0.0107, 7200, 1.2, 19, 0.0, 250, "Axe", 20),
        MaterialProfitReference("Piedra", "Stone", 0.0207, 14400, 2.2, 17, 0.0321, 130, "Pickaxe", 20),
        MaterialProfitReference("Hierro", "Iron", 0.0701, 28800, 0.5, 10, 0.1035, 40, "Stone Pickaxe", 20),
        MaterialProfitReference("Oro", "Gold", 0.3, 86400, 1.0, 6, 0.3505, 12, "Iron Pickaxe", 80),
        MaterialProfitReference("Crimstone", "Crimstone", 0.696, 86400, 1.0, 2, 0.9, 7, "Gold Pickaxe", 100)
    )

    private companion object {
        private const val STATE_SELECTED_SECTION = "alarmasfl_selected_section"
        private const val PREF_SELECTED_SECTION = "selected_section"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        selectedSectionIndex = (
            savedInstanceState?.getInt(STATE_SELECTED_SECTION)
                ?: prefs.getInt(PREF_SELECTED_SECTION, 0)
            ).coerceIn(0, 11)
        try {
        if (Build.VERSION.SDK_INT >= 33) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 10)
        }
        SflData.migrateLegacyAlarms(this)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(18, 18, 18, 24)
            setBackgroundColor(0xFFF1E8D2.toInt())
        }
        fun label(value: String, size: Float = 14f, color: Int = 0xFF334638.toInt()) =
            TextView(this).apply {
                text = value
                textSize = size
                setTextColor(color)
                setPadding(0, 10, 0, 5)
            }
        fun heading(value: String) = label(value, 15f, 0xFFF8F1DF.toInt()).apply {
            setTypeface(null, android.graphics.Typeface.BOLD)
            setPadding(13, 11, 13, 11)
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(0xFF355B3E.toInt())
                cornerRadius = 12f
            }
        }
        fun spinner(items: List<String>, showIcons: Boolean = true) = Spinner(this).apply {
            adapter = styledSpinnerAdapter(items, showIcons)
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(0xFFFFFCF4.toInt())
                cornerRadius = 10f
                setStroke(1, 0xFFB9A783.toInt())
            }
            setPadding(10, 4, 10, 4)
        }
        fun addField(title: String, field: EditText) {
            root.addView(label(title, 13f, 0xFF71806B.toInt()))
            root.addView(field, LinearLayout.LayoutParams(-1, -2))
        }
        fun priceInput(hintText: String) = EditText(this).apply {
            hint = hintText
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL
            setSingleLine(true)
            textSize = 16f
            setPadding(12, 8, 12, 8)
            setTextColor(0xFF263B2D.toInt())
            setHintTextColor(0xFF8B927E.toInt())
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(0xFFFFFCF4.toInt())
                cornerRadius = 10f
                setStroke(1, 0xFFD1C5A9.toInt())
            }
        }

        root.addView(label("🌻  ALARMASFL", 25f, 0xFF294B32.toInt()).apply {
            setTypeface(null, android.graphics.Typeface.BOLD)
            setPadding(2, 8, 0, 0)
        })
        root.addView(label("HERRAMIENTAS DE MERCADO · SUNFLOWER LAND", 10f, 0xFF71806B.toInt()))
        updateLabel = label("Sin datos", 11f, 0xFF71806B.toInt())
        root.addView(updateLabel)
        errorLabel = label("", 11f, 0xFFFFB4A8.toInt())
        root.addView(errorLabel)

        root.addView(heading("1. MERCADO"))
        source = spinner(listOf("Plaza (P2P)", "Sequence"), showIcons = false)
        source.setSelection(if (prefs.getString("source", "p2p") == "seq") 1 else 0)
        root.addView(source)

        root.addView(heading("2. CONFIGURA TU WIDGET"))
        root.addView(label("Elige un objeto para mostrarlo en una sola tarjeta con su gráfica.", 12f, 0xFF71806B.toInt()))
        widgetItem = spinner(crops); root.addView(widgetItem)
        root.addView(label("Período de la gráfica", 13f, 0xFF71806B.toInt()))
        historyPeriod = spinner(periodLabels); root.addView(historyPeriod)
        root.addView(Button(this).apply {
            text = "GUARDAR CONFIGURACIÓN DEL WIDGET"
            setOnClickListener {
                val selectedName = widgetItem.selectedItem?.toString() ?: "Pepper"
                val item = findWidgetMarketItem(selectedName)
                val keys = watchedMarketKeys()
                if (currentMarket() == "p2p" && item != null && !keys.contains(item.key)) {
                    if (keys.size >= 30) {
                        Toast.makeText(this@MainActivity, "Ya tienes 30 objetos en seguimiento. Quita uno del mercado para añadir este al widget.", Toast.LENGTH_LONG).show()
                        return@setOnClickListener
                    }
                    keys.add(item.key)
                    prefs.edit().putStringSet("marketplace_watchlist", HashSet(keys)).apply()
                }
                prefs.edit()
                    .putString("widget_item", selectedName)
                    .putString("widget_item_key", item?.key ?: selectedName)
                    .putString("history_period", periodKeys.getOrElse(historyPeriod.selectedItemPosition) { "24h" })
                    .apply()
                SflWidgetProvider.updateAll(this@MainActivity)
                if (item != null && currentMarket() == "p2p") SflWork.refreshNow(this@MainActivity)
                Toast.makeText(this@MainActivity, "Widget configurado", Toast.LENGTH_SHORT).show()
            }
        })

        root.addView(heading("3. CONFIGURA LAS ALARMAS DE COMPRA Y VENTA"))
        root.addView(label("Cultivo que quieres vigilar", 13f, 0xFF71806B.toInt()))
        cropForAlarm = spinner(crops); root.addView(cropForAlarm)
        alarmBuy = priceInput("Comprar cuando baje a… (ej. 0.020)")
        addField("Precio de COMPRA (opcional)", alarmBuy)
        alarmSell = priceInput("Vender cuando suba a… (ej. 0.030)")
        addField("Precio de VENTA (opcional)", alarmSell)
        root.addView(label("Puedes indicar uno o los dos precios. Cada objetivo crea una alarma independiente.", 11f, 0xFF71806B.toInt()))
        root.addView(Button(this).apply {
            text = "GUARDAR ALARMA(S)"
            setOnClickListener {
                val crop = cropForAlarm.selectedItem?.toString()
                val buyText = alarmBuy.text.toString().trim().replace(',', '.')
                val sellText = alarmSell.text.toString().trim().replace(',', '.')
                val buy = buyText.takeIf { it.isNotEmpty() }?.toDoubleOrNull()
                val sell = sellText.takeIf { it.isNotEmpty() }?.toDoubleOrNull()
                if (crop == null || (buyText.isNotEmpty() && (buy == null || buy <= 0.0)) ||
                    (sellText.isNotEmpty() && (sell == null || sell <= 0.0)) ||
                    (buy == null && sell == null)) {
                    Toast.makeText(this@MainActivity, "Introduce un precio de compra, de venta o ambos.", Toast.LENGTH_LONG).show()
                    return@setOnClickListener
                }
                if (buy != null) SflData.addAlarm(this@MainActivity, crop, currentMarket(), "buy", buy)
                if (sell != null) SflData.addAlarm(this@MainActivity, crop, currentMarket(), "sell", sell)
                alarmBuy.text.clear()
                alarmSell.text.clear()
                refreshAlarmList()
                SflWidgetProvider.updateAll(this@MainActivity)
                Toast.makeText(this@MainActivity, "Alarma(s) guardada(s)", Toast.LENGTH_SHORT).show()
            }
        })

        root.addView(heading("6. CALCULADORA DE COMPRA Y REVENTA"))
        root.addView(label("La comisión depende de la isla y del VIP de la granja cargada; también se considera el Trading Shrine si está activo.", 11f, 0xFF71806B.toInt()))
        val commissionInfo = label("Carga una granja para conocer su comisión P2P.", 11f, 0xFF71806B.toInt()).apply { styleReportPanel(this) }
        root.addView(commissionInfo)
        val investmentInput = priceInput("Ej. 6.3")
        addField("INVERSIÓN TOTAL", investmentInput)
        val buyUnitInput = priceInput("Ej. 0.0063")
        addField("PRECIO DE COMPRA POR UNIDAD", buyUnitInput)
        val sellUnitInput = priceInput("Ej. 0.0069")
        addField("PRECIO DE VENTA POR UNIDAD", sellUnitInput)
        val calculatorResult = label("Introduce inversión y precios para calcular.", 14f, 0xFF334638.toInt()).apply { styleReportPanel(this) }
        root.addView(calculatorResult)
        val minimumSellResult = label("Precio mínimo de venta: --", 16f, 0xFF2F713F.toInt()).apply {
            setTypeface(null, android.graphics.Typeface.BOLD)
            styleReportPanel(this, highlight = true)
        }
        root.addView(minimumSellResult)
        root.addView(Button(this).apply {
            text = "VER CÁLCULO EXACTO"
            setOnClickListener {
                val investment = investmentInput.text.toString().trim().replace(',', '.').toDoubleOrNull()
                val buyUnit = buyUnitInput.text.toString().trim().replace(',', '.').toDoubleOrNull()
                val sellUnit = sellUnitInput.text.toString().trim().replace(',', '.').toDoubleOrNull()
                val fee = currentFarmSaleFee()
                val details = StringBuilder()
                details.append("MODO DE REVISIÓN · COMPRA Y REVENTA\n\n")
                if (fee == null) {
                    details.append("No se puede sustituir la comisión porque todavía no hay una granja cargada con isla identificada.\n\n")
                    details.append("Fórmula de comisión: tasa base de la isla; si hay VIP se multiplica por 0.5; si el Trading Shrine está activo se restan 0.025 (2.5 puntos porcentuales).")
                } else {
                    details.append(commissionAuditDetails(fee)).append("\n\n")
                    details.append("Factor neto = 1 − comisión = ")
                        .append("1 − ").append(calcFmt(fee.rate)).append(" = ")
                        .append(calcFmt(1.0 - fee.rate)).append("\n\n")
                }
                if (investment == null || buyUnit == null || investment <= 0.0 || buyUnit <= 0.0) {
                    details.append("Faltan datos válidos para sustituir la fórmula.\n")
                    details.append("Introduce inversión total y precio de compra por unidad.")
                } else if (fee != null) {
                    val netFactor = 1.0 - fee.rate
                    val quantity = investment / buyUnit
                    details.append("1) Cantidad comprada = inversión ÷ precio de compra\n")
                    details.append(calcFmt(investment)).append(" ÷ ").append(calcFmt(buyUnit))
                        .append(" = ").append(calcFmt(quantity)).append(" unidades\n\n")
                    if (netFactor <= 0.0) {
                        details.append("La comisión es del 100%: el ingreso neto por venta sería 0. No existe un precio de equilibrio finito.")
                    } else {
                        val minimumSell = buyUnit / netFactor
                        details.append("2) Precio mínimo de venta = precio de compra ÷ (1 − comisión)\n")
                        details.append(calcFmt(buyUnit)).append(" ÷ ").append(calcFmt(netFactor))
                            .append(" = ").append(calcFmt(minimumSell)).append(" FLOWER/unidad\n\n")
                        if (sellUnit == null || sellUnit <= 0.0) {
                            details.append("No se introdujo precio de venta. Por eso solo se calcula la cantidad comprable y el precio mínimo para no perder.")
                        } else {
                            val grossRevenue = quantity * sellUnit
                            val netRevenue = grossRevenue * netFactor
                            val profit = netRevenue - investment
                            val roi = profit / investment * 100.0
                            details.append("3) Venta bruta = cantidad × precio de venta\n")
                            details.append(calcFmt(quantity)).append(" × ").append(calcFmt(sellUnit))
                                .append(" = ").append(calcFmt(grossRevenue)).append(" FLOWER\n\n")
                            details.append("4) Venta neta = venta bruta × (1 − comisión)\n")
                            details.append(calcFmt(grossRevenue)).append(" × ").append(calcFmt(netFactor))
                                .append(" = ").append(calcFmt(netRevenue)).append(" FLOWER\n\n")
                            details.append("5) Ganancia = venta neta − inversión\n")
                            details.append(calcFmt(netRevenue)).append(" − ").append(calcFmt(investment))
                                .append(" = ").append(calcFmt(profit)).append(" FLOWER\n\n")
                            details.append("6) ROI = ganancia ÷ inversión × 100\n")
                            details.append(calcFmt(profit)).append(" ÷ ").append(calcFmt(investment))
                                .append(" × 100 = ").append("%.4f".format(java.util.Locale.US, roi)).append("%")
                        }
                    }
                }
                val auditInputs = listOf(
                    "Inversión total: " + (investment?.let { calcFmt(it) + " FLOWER" } ?: "no válida"),
                    "Precio de compra por unidad: " + (buyUnit?.let { calcFmt(it) + " FLOWER" } ?: "no válido"),
                    "Precio de venta por unidad: " + (sellUnit?.let { calcFmt(it) + " FLOWER" } ?: "no introducido"),
                    "Comisión: " + (fee?.let { calcFmt(it.rate * 100.0) + "% · " + it.island } ?: "no disponible"),
                    "VIP: " + (fee?.let { if (it.vipActive) "activo" else "inactivo" } ?: "desconocido"),
                    "Trading Shrine: " + (fee?.let { if (it.tradingShrineActive) "activo" else "inactivo" } ?: "desconocido")
                )
                val auditWarnings = mutableListOf<String>()
                if (fee == null) auditWarnings += "Falta una granja cargada con isla identificada; no se puede validar la comisión."
                if (investment == null || investment <= 0.0) auditWarnings += "La inversión total falta o no es válida."
                if (buyUnit == null || buyUnit <= 0.0) auditWarnings += "El precio de compra por unidad falta o no es válido."
                if (sellUnit == null || sellUnit <= 0.0) auditWarnings += "No se introdujo un precio de venta; solo puede calcularse el punto de equilibrio."
                saveCalculationAudit(
                    module = "Compra y reventa",
                    title = "Cálculo exacto de operación",
                    status = if (auditWarnings.isEmpty()) "OK" else "INCOMPLETO",
                    inputs = auditInputs,
                    steps = details.toString().lines().filter { it.isNotBlank() },
                    result = calculatorResult.text.toString() + "\n" + minimumSellResult.text.toString(),
                    warnings = auditWarnings
                )
                android.app.AlertDialog.Builder(this@MainActivity)
                    .setTitle("Desglose matemático")
                    .setMessage(details.toString())
                    .setPositiveButton("Cerrar", null)
                    .show()
            }
        })
        val calculate = {
            val investment = investmentInput.text.toString().trim().replace(',', '.').toDoubleOrNull()
            val buyUnit = buyUnitInput.text.toString().trim().replace(',', '.').toDoubleOrNull()
            val sellUnit = sellUnitInput.text.toString().trim().replace(',', '.').toDoubleOrNull()
            val fee = currentFarmSaleFee()
            if (fee == null) {
                commissionInfo.text = "Comisión no disponible: carga una granja con isla identificada."
                calculatorResult.text = "Falta cargar el Farm ID y los datos de su isla/VIP para calcular la comisión."
                minimumSellResult.text = "Precio mínimo de venta: --"
            } else {
                val netFactor = 1.0 - fee.rate
                val islandName = fee.island.replaceFirstChar { it.uppercase() }
                commissionInfo.text = "Comisión P2P: " +
                    "%.2f".format(java.util.Locale.US, fee.rate * 100.0) +
                    "% · Isla: " + islandName +
                    " · VIP: " + if (fee.vipActive) "activo" else "inactivo" +
                    " · Trading Shrine: " + if (fee.tradingShrineActive) "activo" else "inactivo"
                if (investment == null || buyUnit == null || investment <= 0.0 || buyUnit <= 0.0) {
                    calculatorResult.text = "Introduce una inversión y un precio de compra válidos."
                    minimumSellResult.text = "Precio mínimo de venta: --"
                } else {
                val quantity = investment / buyUnit
                minimumSellResult.text = if (netFactor <= 0.0) {
                    "No existe precio de equilibrio: comisión del 100%."
                } else {
                    "Precio mínimo para no perder: " + calcFmt(buyUnit / netFactor)
                }
                if (sellUnit == null || sellUnit <= 0.0) {
                    calculatorResult.text = "Cantidad comprable: " + calcFmt(quantity) + " unidades."
                } else {
                    val netRevenue = quantity * sellUnit * netFactor
                    val profit = netRevenue - investment
                    val roi = profit / investment * 100.0
                    calculatorResult.text = "Cantidad: " + calcFmt(quantity) +
                        "\nVenta neta: " + calcFmt(netRevenue) +
                        "\nResultado: " + (if (profit >= 0) "+" else "") + calcFmt(profit) +
                        "\nRentabilidad: " + "%.2f".format(java.util.Locale.US, roi) + "%"
                    calculatorResult.setTextColor(if (profit >= 0) 0xFF9BDE8D.toInt() else 0xFFFF8D82.toInt())
                }
                }
            }
        }
        val calculatorWatcher = object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) { calculate() }
            override fun afterTextChanged(s: android.text.Editable?) {}
        }
        investmentInput.addTextChangedListener(calculatorWatcher)
        buyUnitInput.addTextChangedListener(calculatorWatcher)
        sellUnitInput.addTextChangedListener(calculatorWatcher)
        calculate()

        root.addView(heading("7. MATERIALES · BASE DE RENTABILIDAD"))
        root.addView(label(
            "Esta sección reúne precios, tiempos y costes de las herramientas. El cálculo final de ganancias se activará cuando estén validadas las cantidades exactas que entrega cada uso. La comisión P2P sí se calcula con la granja cargada.",
            11f, 0xFF71806B.toInt()
        ))
        val auditModeToggle = CheckBox(this).apply {
            text = "MODO DE REVISIÓN: mostrar fórmulas y pasos matemáticos"
            isChecked = prefs.getBoolean("calculation_audit_mode", true)
            setOnCheckedChangeListener { _, checked ->
                prefs.edit().putBoolean("calculation_audit_mode", checked).apply()
                refreshMaterialProfitSummary()
                refreshCropGrowthSummary()
                updateCalculationAuditStatus()
            }
        }
        root.addView(auditModeToggle)
        val includeMaterialP2pCosts = CheckBox(this).apply {
            text = "Incluir coste P2P de los recursos de las herramientas"
            isChecked = prefs.getBoolean("material_include_p2p_costs", true)
            setOnCheckedChangeListener { _, checked ->
                prefs.edit().putBoolean("material_include_p2p_costs", checked).apply()
                refreshMaterialProfitSummary()
            }
        }
        val includeMaterialCoinCosts = CheckBox(this).apply {
            text = "Incluir Coins de las herramientas"
            isChecked = prefs.getBoolean("material_include_tool_coins", true)
            setOnCheckedChangeListener { _, checked ->
                prefs.edit().putBoolean("material_include_tool_coins", checked).apply()
                refreshMaterialProfitSummary()
            }
        }
        root.addView(includeMaterialP2pCosts)
        root.addView(includeMaterialCoinCosts)
        materialProfitSummary = label("", 12f, 0xFF334638.toInt()).apply {
            styleReportPanel(this)
            visibility = View.GONE
        }
        root.addView(materialProfitSummary)
        materialTableContainer = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(materialTableContainer)
        root.addView(Button(this).apply {
            text = "VER DESGLOSE MATEMÁTICO DE MATERIALES"
            setOnClickListener {
                val expanded = materialProfitSummary.visibility != View.VISIBLE
                materialProfitSummary.visibility = if (expanded) View.VISIBLE else View.GONE
                text = if (expanded) "OCULTAR DESGLOSE DE MATERIALES" else "VER DESGLOSE MATEMÁTICO DE MATERIALES"
            }
        })
        root.addView(Button(this).apply {
            text = "REGISTRAR AUDITORÍA DE MATERIALES"
            setOnClickListener { saveMaterialAuditSnapshot() }
        })
        // Materials are rendered lazily when this section is opened.

        root.addView(heading("8. CULTIVOS Y TIEMPOS BASE"))
        root.addView(label("Toca cualquier encabezado para ordenar. El margen/24 h usa producción base + skills y precio P2P verificado, menos semillas oficiales; invernadero se audita aparte.", 13f, 0xFF71806B.toInt()))
        cropTableContainer = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(cropTableContainer)
        cropGrowthSummary = label("", 12f, 0xFF334638.toInt()).apply {
            styleReportPanel(this)
            visibility = View.GONE
        }
        root.addView(Button(this).apply {
            text = "VER AUDITORÍA Y FÓRMULAS COMPLETAS"
            setOnClickListener {
                val expanded = cropGrowthSummary.visibility != View.VISIBLE
                cropGrowthSummary.visibility = if (expanded) View.VISIBLE else View.GONE
                text = if (expanded) "OCULTAR AUDITORÍA DETALLADA" else "VER AUDITORÍA Y FÓRMULAS COMPLETAS"
            }
        })
        root.addView(cropGrowthSummary)
        root.addView(Button(this).apply {
            text = "REGISTRAR AUDITORÍA DE CULTIVOS"
            setOnClickListener { saveCropAuditSnapshot() }
        })
        // Crop calculations are rendered lazily when this section is opened.

        root.addView(heading("8B. ANIMALES · COMIDA Y RENTABILIDAD"))
        animalProfitabilityContainer = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(animalProfitabilityContainer)

        root.addView(heading("9. DEPURACIÓN DE CÁLCULOS · VERSIÓN DE PRUEBA"))
        calculationAuditStatus = label("Preparando registro de cálculos...", 11f, 0xFF71806B.toInt()).apply { styleReportPanel(this) }
        root.addView(calculationAuditStatus)
        root.addView(Button(this).apply {
            text = "VER HISTORIAL Y DESGLOSES"
            setOnClickListener { showCalculationAuditHistory() }
        })
        root.addView(Button(this).apply {
            text = "BORRAR HISTORIAL DE DEPURACIÓN"
            setOnClickListener { confirmClearCalculationAuditHistory() }
        })
        updateCalculationAuditStatus()

        root.addView(heading("10. OTRAS HERRAMIENTAS · COMING SOON"))
        val comingSoonItems = listOf(
            "ANIMALES Y ABEJAS" to "Parcial en prueba · Gallina y comparador de comida integrados; faltan las filas Excel de vacas, ovejas, cerdos y abejas.",
            "COCINA Y COMIDA" to "Coming soon · Recetas, raciones, tiempos, XP, costes P2P y efectos de skills, ropa y boosts.",
            "PESCA" to "Coming soon · Cañas, cebos, probabilidades, coste de captura, valor P2P y experiencia.",
            "PRODUCCIÓN AVANZADA" to "Coming soon · Frutas, invernadero, Crop Machine, flores y producción diaria real.",
            "EDIFICIOS Y MEJORAS" to "Coming soon · Requisitos, materiales, Coins, tiempos de construcción, niveles y compostadores.",
            "ARTESANÍA Y RECETAS" to "Coming soon · Ingredientes, cantidades, posiciones de fabricación y coste total frente al precio P2P.",
            "INVENTARIO, COFRES Y SUBASTAS" to "Coming soon · Valor del inventario, decisión de vender o guardar, probabilidades y valor esperado de premios.",
        )
        comingSoonItems.forEach { (title, description) ->
            val card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(13, 10, 13, 10)
                background = android.graphics.drawable.GradientDrawable().apply {
                    setColor(0xFFE8DDC5.toInt())
                    cornerRadius = 12f
                    setStroke(1, 0xFFC9B997.toInt())
                }
            }
            card.addView(label(title, 13f, 0xFF334638.toInt()).apply {
                setTypeface(null, android.graphics.Typeface.BOLD)
                setPadding(0, 2, 0, 3)
            })
            card.addView(label(description, 11f, 0xFF71806B.toInt()).apply {
                setPadding(0, 0, 0, 2)
            })
            root.addView(card, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = 8 })
        }
        root.addView(heading("11. SKILLS Y NFT · PLANIFICADOR"))
        skillsNftContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, dp(6), 0, dp(8))
        }
        root.addView(skillsNftContainer)


        root.addView(heading("4. ALARMAS CONFIGURADAS"))
        alarmList = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(alarmList)
        root.addView(label("Las consultas automáticas se ejecutan en segundo plano. Android puede espaciar las actualizaciones.", 11f, 0xFF71806B.toInt()))

        source.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: AdapterView<*>?) {}
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                if (updatingMarket) return
                saveMarket()
                loadCrops()
                refreshAlarmList()
                refreshMarketItems()
            }
        }

        fun applyControlStyle(view: View) {
            when (view) {
                is Button -> {
                    view.background = android.graphics.drawable.GradientDrawable().apply {
                        setColor(0xFF47764A.toInt())
                        cornerRadius = 12f
                        setStroke(1, 0xFF315B38.toInt())
                    }
                    view.setTextColor(0xFFFFF8E9.toInt())
                    view.textSize = 13f
                    view.isAllCaps = false
                    view.setPadding(14, 12, 14, 12)
                    view.elevation = 2f
                }
                is Spinner -> {
                    view.background = android.graphics.drawable.GradientDrawable().apply {
                        setColor(0xFFFFFCF4.toInt())
                        cornerRadius = 10f
                        setStroke(1, 0xFFD1C5A9.toInt())
                    }
                    view.setPadding(10, 4, 10, 4)
                }
                is CheckBox -> view.buttonTintList = android.content.res.ColorStateList.valueOf(0xFF47764A.toInt())
            }
            if (view is LinearLayout) for (i in 0 until view.childCount) applyControlStyle(view.getChildAt(i))
        }
        applyControlStyle(root)
        window.statusBarColor = 0xFF2D211D.toInt()
        window.navigationBarColor = 0xFF2D211D.toInt()
        buildNavigationShell(root)
        loadCrops()
        loadWidgetSettings()
        refreshAlarmList()

        SflWork.schedule(this)
        SflWork.refreshNow(this)
        } catch (error: Throwable) {
            showStartupDiagnostic(error)
        }
    }

    private fun showStartupDiagnostic(error: Throwable) {
        val details = android.util.Log.getStackTraceString(error)
        try {
            prefs.edit().putString("startup_crash_report", details).apply()
        } catch (_: Throwable) { }
        val page = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(22), dp(18), dp(22))
            setBackgroundColor(0xFF2D211D.toInt())
        }
        page.addView(TextView(this).apply {
            text = "ALARMA SFL · DIAGNÓSTICO DE INICIO"
            textSize = 20f
            setTypeface(null, android.graphics.Typeface.BOLD)
            setTextColor(0xFFFFD987.toInt())
        })
        page.addView(TextView(this).apply {
            text = "La aplicación encontró un error al iniciar. No hace falta desinstalarla ni borrar tus datos. Copia este informe y envíamelo para corregir la causa."
            textSize = 14f
            setTextColor(0xFFFFEBD0.toInt())
            setPadding(0, dp(12), 0, dp(12))
        })
        page.addView(Button(this).apply {
            text = "COPIAR INFORME DEL ERROR"
            isAllCaps = false
            setOnClickListener {
                val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
                clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Error de inicio AlarmaSFL", details))
                Toast.makeText(this@MainActivity, "Informe copiado. Pégalo aquí en el chat.", Toast.LENGTH_LONG).show()
            }
        })
        page.addView(ScrollView(this).apply {
            isFillViewport = false
            addView(TextView(this@MainActivity).apply {
                text = details.ifBlank { "Error sin información de stack trace." }
                textSize = 15f
                setTextColor(0xFFFFEBD0.toInt())
                setTextIsSelectable(true)
                setPadding(dp(10), dp(12), dp(10), dp(12))
            })
        }, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(page)
    }


    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()

    private fun buildNavigationShell(toolsRoot: LinearLayout) {
        val rootShell = FrameLayout(this).apply { setBackgroundColor(0xFFF1E8D2.toInt()) }
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(0xFFF1E8D2.toInt())
        }
        val toolbar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(5), dp(14), dp(5))
            setBackgroundColor(0xFF271D1B.toInt())
            elevation = dp(4).toFloat()
        }
        val menuButton = TextView(this).apply {
            text = "☰"
            textSize = 23f
            gravity = Gravity.CENTER
            setTextColor(0xFFFFD987.toInt())
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(0xFF382B3D.toInt()); cornerRadius = dp(11).toFloat()
                setStroke(dp(1), 0xFF8E704D.toInt())
            }
            isClickable = true
            isFocusable = true
            contentDescription = "Abrir menú lateral"
        }
        toolbar.addView(menuButton, LinearLayout.LayoutParams(dp(44), dp(42)).apply { rightMargin = dp(12) })
        val sectionTitle = TextView(this).apply {
            text = "INICIO"; textSize = 16f
            setTypeface(null, android.graphics.Typeface.BOLD)
            setTextColor(0xFFFFE7B0.toInt()); letterSpacing = 0.08f
        }
        toolbar.addView(sectionTitle, LinearLayout.LayoutParams(0, -2, 1f))
        toolbar.addView(TextView(this).apply {
            text = "🌻"; textSize = 22f; gravity = Gravity.CENTER
        }, LinearLayout.LayoutParams(dp(36), dp(42)))

        val groups = linkedMapOf(
            "Inicio" to LinearLayout(this),
            "Configuración de mercado" to LinearLayout(this),
            "Alarmas" to LinearLayout(this),
            "Calculadoras" to LinearLayout(this),
            "Materiales" to LinearLayout(this),
            "Cultivos" to LinearLayout(this),
            "Animales" to LinearLayout(this),
            "Depuración" to LinearLayout(this),
            "Más módulos" to LinearLayout(this)
        )
        groups.values.forEach { it.orientation = LinearLayout.VERTICAL; it.setPadding(dp(16), dp(14), dp(16), dp(24)) }
        var activeGroup = "Inicio"
        val originalChildren = (0 until toolsRoot.childCount).map { toolsRoot.getChildAt(it) }
        // Detach the existing views before moving them into their new section containers.
        // A View cannot be attached to two parents at the same time.
        toolsRoot.removeAllViews()
        originalChildren.forEach { child ->
            if (child is TextView) {
                val heading = child.text?.toString().orEmpty()
                activeGroup = when {
                    heading.startsWith("1. MERCADO") || heading.startsWith("2. CONFIGURA") -> "Configuración de mercado"
                    heading.startsWith("3. CONFIGURA") || heading.startsWith("4. ALARMAS") -> "Alarmas"
                    heading.startsWith("6. CALCULADORA") -> "Calculadoras"
                    heading.startsWith("7. MATERIALES") -> "Materiales"
                    heading.startsWith("8. CULTIVOS") -> "Cultivos"
                    heading.startsWith("8B. ANIMALES") -> "Animales"
                    heading.startsWith("9. DEPURACIÓN") -> "Depuración"
                    heading.startsWith("10. OTRAS") -> "Más módulos"
                    else -> activeGroup
                }
            }
            groups[activeGroup]?.addView(child)
        }

        fun pageHeader(title: String, subtitle: String): LinearLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(15), dp(13), dp(15), dp(13))
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(0xFF355B3E.toInt()); cornerRadius = dp(16).toFloat()
                setStroke(dp(1), 0xFFB78D50.toInt())
            }
            addView(TextView(this@MainActivity).apply {
                text = title; textSize = 21f; setTypeface(null, android.graphics.Typeface.BOLD)
                setTextColor(0xFFFFF5DF.toInt())
            })
            addView(TextView(this@MainActivity).apply {
                text = subtitle; textSize = 12f; setTextColor(0xFFD9E2C9.toInt())
                setPadding(0, dp(4), 0, 0)
            })
        }
        fun scrollPage(body: LinearLayout, title: String, subtitle: String): ScrollView {
            val page = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(12), dp(12), dp(12), dp(18))
                setBackgroundColor(0xFFF1E8D2.toInt())
            }
            page.addView(pageHeader(title, subtitle), LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(12) })
            page.addView(body, LinearLayout.LayoutParams(-1, -2))
            return ScrollView(this).apply { isFillViewport = true; addView(page) }
        }

        val homePage = buildHomePage()
        val marketPage = buildMarketPage()
        val widgetPage = scrollPage(groups["Configuración de mercado"]!!, "Widget y mercado", "Configura la fuente de precios y el objeto que aparece en tu widget.")
        val farmPage = buildFarmPage()
        val alarmPage = scrollPage(groups["Alarmas"]!!, "Alarmas", "Crea alertas y administra tus objetivos de compra y venta.")
        val calculatorPage = scrollPage(groups["Calculadoras"]!!, "Calculadoras", "Herramientas para estimar inversiones, comisiones y beneficios.")
        val materialPage = scrollPage(groups["Materiales"]!!, "Materiales", "Costes, herramientas y rentabilidad de recursos.")
        val cropPage = scrollPage(groups["Cultivos"]!!, "Cultivos", "Tiempos de crecimiento y análisis de producción.")
        val animalPage = scrollPage(groups["Animales"]!!, "Animales", "Alimentación y comparación de rentabilidad.")
        val debugPage = scrollPage(groups["Depuración"]!!, "Depuración de cálculos", "Registro técnico de entradas, fórmulas, pasos y resultados.")
        val morePage = scrollPage(groups["Más módulos"]!!, "Más módulos", "Secciones que se irán incorporando progresivamente.")
        farmWorkshop = FarmWorkshop(
            activity = this,
            farmProvider = { prefs.getString("farm_profile_json", null)?.let { raw ->
                try { org.json.JSONObject(raw) } catch (_: Exception) { null }
            } },
            p2pPrice = { name ->
                if (currentMarket() != "p2p") null
                else (findMaterialMarketItem(name) ?: findWidgetMarketItem(name))?.let { marketPriceFor(it) }
            },
            saleFee = { currentFarmSaleFee()?.rate }
        )
        val workshopPage = farmWorkshop.buildPage()
        val pages = listOf(homePage, marketPage, farmPage, alarmPage, cropPage, animalPage, materialPage, calculatorPage, debugPage, morePage, widgetPage, workshopPage)
        pages.forEach { it.visibility = View.GONE }
        val pageHost = FrameLayout(this)
        pages.forEach { pageHost.addView(it, FrameLayout.LayoutParams(-1, -1)) }
        content.addView(toolbar, LinearLayout.LayoutParams(-1, dp(54)))
        content.addView(pageHost, LinearLayout.LayoutParams(-1, 0, 1f))
        rootShell.addView(content, FrameLayout.LayoutParams(-1, -1))

        val drawerOverlay = FrameLayout(this).apply { visibility = View.GONE; isClickable = true }
        drawerOverlay.addView(View(this).apply {
            setBackgroundColor(0x990A0810.toInt())
            setOnClickListener { drawerOverlay.visibility = View.GONE }
        }, FrameLayout.LayoutParams(-1, -1))
        val drawer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(18), dp(12), dp(16))
            setBackgroundColor(0xFF211B2A.toInt())
            elevation = dp(14).toFloat()
            setOnClickListener { }
        }
        drawer.addView(TextView(this).apply {
            text = "🌻  ALARMA SFL"; textSize = 20f
            setTypeface(null, android.graphics.Typeface.BOLD); setTextColor(0xFFFFD987.toInt())
            setPadding(dp(5), dp(8), dp(5), dp(3))
        })
        drawer.addView(TextView(this).apply {
            text = "SUNFLOWER LAND"; textSize = 10f; letterSpacing = 0.18f
            setTextColor(0xFFB9A17A.toInt()); setPadding(dp(7), 0, dp(5), dp(18))
        })
        drawer.addView(View(this).apply { setBackgroundColor(0xFF806344.toInt()) },
            LinearLayout.LayoutParams(-1, dp(1)).apply { bottomMargin = dp(12) })

        val nav = listOf(
            Triple("Inicio", "⌂", 0), Triple("Mercado", "▤", 1), Triple("Granja", "♧", 2),
            Triple("Alarmas", "◷", 3), Triple("Cultivos", "♣", 4), Triple("Animales", "🐾", 5),
            Triple("Materiales", "◇", 6), Triple("Calculadoras", "％", 7),
            Triple("Depuración", "⌕", 8), Triple("Más módulos", "＋", 9), Triple("Widget", "▣", 10),
            Triple("Taller", "✦", 11)
        )
        val navButtons = nav.map { (title, mark, index) ->
            val button = TextView(this).apply {
                text = "$mark     $title"; textSize = 14f
                setTypeface(null, android.graphics.Typeface.BOLD)
                setTextColor(0xFFFFE9BD.toInt()); gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(14), 0, dp(10), 0); isClickable = true; isFocusable = true
                background = android.graphics.drawable.GradientDrawable().apply {
                    setColor(0xFF30283A.toInt()); cornerRadius = dp(10).toFloat()
                    setStroke(dp(1), 0xFF51443F.toInt())
                }
            }
            drawer.addView(button, LinearLayout.LayoutParams(-1, dp(50)).apply { bottomMargin = dp(7) })
            button.setOnClickListener { switchTab?.invoke(index) }
            button
        }
        drawer.addView(View(this), LinearLayout.LayoutParams(1, 0, 1f))
        drawer.addView(TextView(this).apply {
            text = "Navegación"; textSize = 10f; setTextColor(0xFF95836C.toInt())
            setPadding(dp(7), dp(8), dp(7), 0)
        })
        drawerOverlay.addView(drawer, FrameLayout.LayoutParams(dp(286), -1, Gravity.START))
        rootShell.addView(drawerOverlay, FrameLayout.LayoutParams(-1, -1))
        menuButton.setOnClickListener { drawerOverlay.visibility = if (drawerOverlay.visibility == View.VISIBLE) View.GONE else View.VISIBLE }

        switchTab = { index ->
            selectedSectionIndex = index.coerceIn(0, pages.lastIndex)
            prefs.edit().putInt(PREF_SELECTED_SECTION, selectedSectionIndex).apply()
            val activeIndex = selectedSectionIndex
            pages.forEachIndexed { pageIndex, page -> page.visibility = if (pageIndex == activeIndex) View.VISIBLE else View.GONE }
            sectionTitle.text = nav.getOrNull(activeIndex)?.first?.uppercase(java.util.Locale.ROOT) ?: "INICIO"
            navButtons.forEachIndexed { buttonIndex, button ->
                val selected = buttonIndex == activeIndex
                button.background = android.graphics.drawable.GradientDrawable().apply {
                    setColor(if (selected) 0xFF65472F.toInt() else 0xFF30283A.toInt())
                    cornerRadius = dp(10).toFloat()
                    setStroke(dp(1), if (selected) 0xFFD5A85F.toInt() else 0xFF51443F.toInt())
                }
                button.setTextColor(if (selected) 0xFFFFD987.toInt() else 0xFFFFE9BD.toInt())
            }
            drawerOverlay.visibility = View.GONE
            if (activeIndex == 1 || activeIndex == 10) {
                refreshMarketItems()
                refreshMarketplaceCatalogIfNeeded()
                val now = System.currentTimeMillis()
                val lastPrices = prefs.getLong("updated", 0L)
                if (currentMarket() == "p2p" && now - marketPriceRefreshRequestedAt >= 5 * 60 * 1000L &&
                    now - lastPrices >= 5 * 60 * 1000L) {
                    marketPriceRefreshRequestedAt = now
                    SflWork.refreshNow(this)
                }
            }
            if (activeIndex == 3) refreshAlarmList()
            if (activeIndex == 4) refreshCropGrowthSummary()
            if (activeIndex == 5) renderAnimalProgressionTable()
            if (activeIndex == 6) refreshMaterialProfitSummary()
            if (activeIndex == 8) updateCalculationAuditStatus()
            if (activeIndex == 9) renderSkillsNftModule()
            if (activeIndex == 11) farmWorkshop.refresh()
        }
        switchTab?.invoke(selectedSectionIndex)
        applyReadableTheme(rootShell)
        setContentView(rootShell)
    }


    override fun onSaveInstanceState(outState: Bundle) {
        outState.putInt(STATE_SELECTED_SECTION, selectedSectionIndex)
        super.onSaveInstanceState(outState)
    }

    private fun styleReportPanel(view: TextView, highlight: Boolean = false) {
        view.setPadding(dp(14), dp(13), dp(14), dp(13))
        view.background = android.graphics.drawable.GradientDrawable().apply {
            setColor(if (highlight) 0xFF30462F.toInt() else 0xFF49362D.toInt())
            cornerRadius = dp(14).toFloat()
            setStroke(dp(1), if (highlight) 0xFF83B86F.toInt() else 0xFF8A6B4B.toInt())
        }
        view.setLineSpacing(dp(3).toFloat(), 1.08f)
        view.setTextIsSelectable(true)
    }

    private fun readableBackgroundColor(color: Int): Int? = when (color) {
        0xFFF1E8D2.toInt() -> 0xFF2D211D.toInt()
        0xFFFFFCF4.toInt(), 0xFFFFFCF5.toInt(),
        0xFFE8DDC5.toInt(), 0xFFE5D8BA.toInt(),
        0xFFE5DCC8.toInt() -> 0xFF49362D.toInt()
        0xFFEFE7D8.toInt() -> 0xFF6B5142.toInt()
        else -> null
    }

    private fun readableTextColor(color: Int): Int? = when (color) {
        0xFF334638.toInt(), 0xFF294B32.toInt(),
        0xFF263B2D.toInt(), 0xFF355B3E.toInt() -> 0xFFFFEBD0.toInt()
        0xFF71806B.toInt(), 0xFF8B927E.toInt(),
        0xFF586454.toInt(), 0xFF858477.toInt(),
        0xFF8A775D.toInt() -> 0xFFD0B991.toInt()
        0xFF2F713F.toInt(), 0xFF47764A.toInt() -> 0xFF9BDE8D.toInt()
        0xFFB33A32.toInt() -> 0xFFFF8D82.toInt()
        else -> null
    }

    private fun applyReadableTheme(view: View) {
        when (val background = view.background) {
            is android.graphics.drawable.ColorDrawable -> {
                readableBackgroundColor(background.color)?.let { view.setBackgroundColor(it) }
            }
            is android.graphics.drawable.GradientDrawable -> {
                val fill = background.color?.defaultColor
                val recolored = fill?.let { readableBackgroundColor(it) }
                if (recolored != null) {
                    background.setColor(recolored)
                    background.setStroke(dp(1), 0xFF876849.toInt())
                }
            }
        }

        if (view is TextView) {
            var recoloredText = readableTextColor(view.currentTextColor)
            if (recoloredText == null) {
                val color = view.currentTextColor
                val luminance = (
                    0.2126 * android.graphics.Color.red(color) +
                    0.7152 * android.graphics.Color.green(color) +
                    0.0722 * android.graphics.Color.blue(color)
                ) / 255.0
                if (luminance < 0.45) recoloredText = 0xFFFFEBD0.toInt()
            }
            if (recoloredText != null) view.setTextColor(recoloredText)

            val currentSp = view.textSize / resources.displayMetrics.scaledDensity
            if (currentSp in 1f..14.99f) view.textSize = 15f
            if (view !is Button) {
                view.setLineSpacing(dp(3).toFloat(), 1.08f)
                if (view.maxLines in 1..2) view.maxLines = 3
            }
        }

        if (view is android.view.ViewGroup) {
            for (index in 0 until view.childCount) {
                applyReadableTheme(view.getChildAt(index))
            }
        }
    }

    private fun screenLabel(text: String, size: Float = 14f, color: Int = 0xFF334638.toInt(), bold: Boolean = false): TextView =
        TextView(this).apply {
            this.text = text
            textSize = size
            setTextColor(color)
            if (bold) setTypeface(null, android.graphics.Typeface.BOLD)
            setPadding(0, dp(6), 0, dp(5))
        }

    private fun screenCard(): android.graphics.drawable.GradientDrawable =
        android.graphics.drawable.GradientDrawable().apply {
            setColor(0xFFFFFCF4.toInt())
            cornerRadius = dp(14).toFloat()
            setStroke(dp(1), 0xFFD1C5A9.toInt())
        }



    private fun renderSortableTable(
        container: LinearLayout,
        headers: List<String>,
        widthsDp: List<Int>,
        rows: List<SortableTableRow>,
        initialSortColumn: Int,
        initialDescending: Boolean,
        numericColumns: Set<Int>,
        onSortChanged: (Int, Boolean) -> Unit
    ) {
        container.removeAllViews()
        if (headers.isEmpty() || headers.size != widthsDp.size) return

        val scroll = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = true
            isFillViewport = false
            clipToPadding = false
            setPadding(0, dp(2), 0, dp(8))
        }
        val tableWidth = widthsDp.sumOf { dp(it) }
        val table = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            minimumWidth = tableWidth
        }
        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(0xFF30231F.toInt())
        }
        val headerViews = mutableListOf<TextView>()
        var sortColumn = initialSortColumn.coerceIn(headers.indices)
        var descending = initialDescending
        lateinit var drawBody: () -> Unit

        fun updateHeaderLabels() {
            headerViews.forEachIndexed { index, view ->
                val arrow = if (index == sortColumn) {
                    if (descending) "  ▼" else "  ▲"
                } else "  ↕"
                view.text = headers[index] + arrow
                view.setTextColor(if (index == sortColumn) 0xFFFFD987.toInt() else 0xFFFFEBD0.toInt())
            }
        }

        headers.forEachIndexed { index, title ->
            val header = TextView(this).apply {
                text = title
                textSize = 14f
                setTypeface(null, android.graphics.Typeface.BOLD)
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(9), dp(10), dp(9), dp(10))
                minHeight = dp(58)
                maxLines = 3
                setLineSpacing(dp(2).toFloat(), 1.05f)
                isClickable = true
                isFocusable = true
                background = android.graphics.drawable.GradientDrawable().apply {
                    setColor(0xFF30231F.toInt())
                    setStroke(dp(1), 0xFF7D6045.toInt())
                }
                setOnClickListener {
                    if (sortColumn == index) {
                        descending = !descending
                    } else {
                        sortColumn = index
                        descending = index in numericColumns && index != 0
                    }
                    onSortChanged(sortColumn, descending)
                    updateHeaderLabels()
                    drawBody()
                }
            }
            headerViews += header
            headerRow.addView(header, LinearLayout.LayoutParams(dp(widthsDp[index]), -1))
        }

        val bodyRows = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }

        fun sortedRows(): List<SortableTableRow> {
            return rows.withIndex().sortedWith { left, right ->
                if (sortColumn in numericColumns) {
                    val lv = left.value.sortValues.getOrNull(sortColumn)
                    val rv = right.value.sortValues.getOrNull(sortColumn)
                    when {
                        lv == null && rv == null -> left.index.compareTo(right.index)
                        lv == null -> 1
                        rv == null -> -1
                        else -> {
                            val compare = lv.compareTo(rv)
                            if (descending) -compare else compare
                        }
                    }
                } else {
                    val compare = left.value.cells.getOrNull(sortColumn).orEmpty()
                        .compareTo(right.value.cells.getOrNull(sortColumn).orEmpty(), ignoreCase = true)
                    if (descending) -compare else compare
                }
            }.map { it.value }
        }

        fun createCell(row: SortableTableRow, column: Int, rowIndex: Int): View {
            val text = row.cells.getOrElse(column) { "—" }
            val imageUrl = row.imageUrls[column]
            val backgroundColor = if (rowIndex % 2 == 0) 0xFF49362D.toInt() else 0xFF403027.toInt()
            val currencyIcon = if (text.contains("FLOWER", ignoreCase = true)) {
                getDrawable(R.drawable.flower_token)?.mutate()
            } else null
            currencyIcon?.setBounds(0, 0, dp(16), dp(16))
            if (!imageUrl.isNullOrBlank()) {
                val cell = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER_VERTICAL
                    setPadding(dp(7), dp(5), dp(7), dp(5))
                    setBackgroundColor(backgroundColor)
                }
                val image = ImageView(this).apply {
                    scaleType = ImageView.ScaleType.FIT_CENTER
                    adjustViewBounds = true
                    contentDescription = text
                }
                cell.addView(image, LinearLayout.LayoutParams(dp(22), dp(22)).apply {
                    marginEnd = dp(5)
                })
                OfficialSflAssets.loadImage(this, imageUrl, image, null, 96)
                cell.addView(TextView(this).apply {
                    this.text = text
                    textSize = 14f
                    setTextColor(0xFFFFEBD0.toInt())
                    gravity = Gravity.CENTER_VERTICAL
                    maxLines = 3
                    setLineSpacing(dp(2).toFloat(), 1.05f)
                    setTypeface(null, if (column == 0) android.graphics.Typeface.BOLD else android.graphics.Typeface.NORMAL)
                    setCompoundDrawablePadding(if (currencyIcon != null) dp(5) else 0)
                    setCompoundDrawables(currencyIcon, null, null, null)
                }, LinearLayout.LayoutParams(0, -1, 1f))
                return cell
            }
            return TextView(this).apply {
                this.text = text
                textSize = 14f
                setTextColor(
                    if (column == headers.lastIndex && numericColumns.contains(column)) 0xFF9BDE8D.toInt()
                    else 0xFFFFEBD0.toInt()
                )
                gravity = if (column == 0) Gravity.CENTER_VERTICAL else Gravity.CENTER
                setPadding(dp(8), dp(7), dp(8), dp(7))
                minHeight = dp(56)
                maxLines = 4
                setLineSpacing(dp(2).toFloat(), 1.05f)
                if (column == 0) setTypeface(null, android.graphics.Typeface.BOLD)
                setCompoundDrawablePadding(if (currencyIcon != null) dp(5) else 0)
                setCompoundDrawables(currencyIcon, null, null, null)
                setBackgroundColor(backgroundColor)
            }
        }

        drawBody = {
            bodyRows.removeAllViews()
            sortedRows().forEachIndexed { rowIndex, row ->
                val rowLayout = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER_VERTICAL
                }
                headers.indices.forEach { column ->
                    rowLayout.addView(
                        createCell(row, column, rowIndex),
                        LinearLayout.LayoutParams(dp(widthsDp[column]), -2)
                    )
                }
                bodyRows.addView(rowLayout, LinearLayout.LayoutParams(tableWidth, -2))
                bodyRows.addView(View(this).apply {
                    setBackgroundColor(0xFF765841.toInt())
                }, LinearLayout.LayoutParams(tableWidth, dp(1)))
            }
            if (rows.isEmpty()) {
                bodyRows.addView(TextView(this).apply {
                    text = "No hay datos para mostrar."
                    textSize = 15f
                    setTextColor(0xFFD0B991.toInt())
                    setPadding(dp(12), dp(18), dp(12), dp(18))
                })
            }
        }

        updateHeaderLabels()
        table.addView(headerRow, LinearLayout.LayoutParams(tableWidth, -2))
        table.addView(bodyRows, LinearLayout.LayoutParams(tableWidth, -2))
        scroll.addView(table, LinearLayout.LayoutParams(tableWidth, -2))
        container.addView(scroll, LinearLayout.LayoutParams(-1, -2))
        drawBody()
    }

    private fun formatTableNumber(value: Double?, decimals: Int = 4): String {
        if (value == null || !value.isFinite()) return "Pendiente"
        return String.format(java.util.Locale.US, "%.${decimals}f", value)
            .trimEnd('0').trimEnd('.')
    }

    private fun animalFoodP2pCost(animalName: String, foodName: String): Double? {
        val requiredFood = when (animalName) {
            "Gallina" -> 1.0
            "Vaca" -> 5.0
            "Oveja" -> 3.0
            "Cerdo" -> 1.0
            else -> return null
        }
        val standardInputs = mapOf(
            "Kernel Blend" to listOf("Corn" to 1.0),
            "Hay" to listOf("Wheat" to 1.0),
            "NutriBarley" to listOf("Barley" to 1.0),
            "Mixed Grain" to listOf("Wheat" to 1.0, "Corn" to 1.0, "Barley" to 1.0),
            "Omnifeed" to listOf("Gem" to 1.0)
        )
        val pigInputs = mapOf(
            "Basic Slop" to listOf("Sunflower" to 800.0, "Potato" to 150.0, "Rhubarb" to 100.0, "Pumpkin" to 60.0, "Zucchini" to 60.0, "Carrot" to 25.0, "Yam" to 25.0, "Cabbage" to 15.0, "Broccoli" to 15.0, "Soybean" to 9.0),
            "Hearty Slop" to listOf("Beetroot" to 15.0, "Pepper" to 15.0, "Cauliflower" to 8.0, "Parsnip" to 5.0, "Tomato" to 20.0, "Lemon" to 4.0, "Blueberry" to 4.0),
            "Rich Slop" to listOf("Eggplant" to 6.0, "Wheat" to 6.0, "Turnip" to 6.0, "Corn" to 5.0, "Onion" to 5.0, "Radish" to 5.0, "Kale" to 4.0, "Artichoke" to 4.0, "Barley" to 3.0, "Orange" to 3.0, "Apple" to 2.0, "Banana" to 2.0, "Anchovy" to 1.0, "Butterflyfish" to 1.0, "Blowfish" to 1.0, "Clownfish" to 1.0, "Sea Bass" to 1.0, "Sea Horse" to 1.0, "Horse Mackerel" to 1.0, "Halibut" to 1.0, "Squid" to 1.0, "Porgy" to 1.0, "Muskellunge" to 1.0, "Wild Mushroom" to 1.0, "Isopod" to 1.0, "Barnacle" to 1.0),
            "Gourmet Slop" to listOf("Rice" to 1.0, "Olive" to 1.0, "Grape" to 1.0, "Celestine" to 1.0, "Lunara" to 1.0, "Duskberry" to 1.0, "Red Snapper" to 1.0, "Moray Eel" to 1.0, "Olive Flounder" to 1.0, "Napoleanfish" to 1.0, "Surgeonfish" to 1.0, "Angelfish" to 1.0, "Zebra Turkeyfish" to 1.0, "Ray" to 1.0, "Hammerhead shark" to 1.0, "Barred Knifejaw" to 1.0, "Walleye" to 1.0, "Rock Blackfish" to 1.0, "Tilapia" to 1.0, "Tuna" to 1.0, "Mahi Mahi" to 1.0, "Blue Marlin" to 1.0, "Oarfish" to 1.0, "Football fish" to 1.0, "Sunfish" to 1.0, "Coelacanth" to 1.0, "Parrotfish" to 1.0, "Whale Shark" to 1.0, "Saw Shark" to 1.0, "White Shark" to 1.0, "Cobia" to 1.0, "Trout" to 1.0, "Weakfish" to 1.0, "Magic Mushroom" to 1.0, "Blue Crab" to 1.0, "Lobster" to 1.0, "Hermit Crab" to 1.0, "Shrimp" to 1.0, "Mussel" to 1.0, "Oyster" to 1.0, "Anemone" to 1.0, "Sea Slug" to 1.0, "Sea Snail" to 1.0, "Garden Eel" to 1.0, "Sea Grapes" to 1.0, "Octopus" to 1.0, "Sea Urchin" to 1.0, "Horseshoe Crab" to 1.0)
        )
        val ingredients = if (animalName == "Cerdo") {
            pigInputs[foodName].orEmpty()
        } else {
            standardInputs[foodName].orEmpty()
        }
        if (ingredients.isEmpty()) return null
        fun p2pPrice(name: String): Double? {
            val item = findMaterialMarketItem(name) ?: findWidgetMarketItem(name)
            return item?.let { marketPriceFor(it) }?.takeIf { it > 0.0 }
        }
        if (animalName == "Cerdo") {
            val pricedOptions = ingredients.map { (name, quantity) ->
                p2pPrice(name)?.let { it * quantity }
            }
            // A Pig Slop can use any one listed ingredient. If one alternative
            // has no P2P quote, the true cheapest recipe is not yet knowable.
            if (pricedOptions.any { it == null }) return null
            return pricedOptions.filterNotNull().minOrNull()
        }
        val prices = ingredients.map { (name, quantity) ->
            val price = p2pPrice(name) ?: return null
            price * quantity
        }
        return prices.sum() * requiredFood
    }

    private fun animalFoodReferenceCost(animalName: String, foodName: String): Double? {
        if (animalName == "Cerdo") {
            return AnimalProfitability.pigCosts.entries.firstOrNull {
                it.key.startsWith(foodName + " ·", ignoreCase = true)
            }?.value
        }
        val animalIndex = when (animalName) {
            "Gallina" -> 0
            "Vaca" -> 1
            "Oveja" -> 2
            else -> return null
        }
        return AnimalProfitability.standardCosts[foodName]?.getOrNull(animalIndex)
    }


    private fun readSkillsCatalog(): org.json.JSONObject =
        assets.open("sfl_skills_data.json").bufferedReader().use { org.json.JSONObject(it.readText()) }

    private fun readBoostsCatalog(): org.json.JSONObject =
        assets.open("sfl_nft_boosts.json").bufferedReader().use { org.json.JSONObject(it.readText()) }

    private fun savedSkillBuild(farm: org.json.JSONObject?): org.json.JSONObject {
        val saved = prefs.getString("sfl_skills_build", null)
        if (!saved.isNullOrBlank()) {
            return try { org.json.JSONObject(saved) } catch (_: Exception) { org.json.JSONObject() }
        }
        val build = org.json.JSONObject()
        val actual = farm?.optJSONObject("bumpkin")?.optJSONObject("skills")
        if (actual != null) {
            val keys = actual.keys()
            while (keys.hasNext()) {
                val name = keys.next()
                val rank = farmNumber(actual.opt(name))?.toInt() ?: 0
                if (rank > 0) build.put(name, rank)
            }
        }
        if (build.length() > 0) prefs.edit().putString("sfl_skills_build", build.toString()).apply()
        return build
    }

    private fun saveSkillBuild(build: org.json.JSONObject) {
        prefs.edit().putString("sfl_skills_build", build.toString()).apply()
    }

    private fun nativeSkillEffectDescription(effect: org.json.JSONObject?, rank: Int): String {
        if (effect == null) return "Efecto base; sin rango configurable."
        val kind = effect.optString("kind", "desconocido")
        val values = effect.optJSONArray("ranks")
        val rankValue = values?.opt(rank - 1)
        val readable = when {
            rankValue is Number -> when (kind) {
                "growthMultiplier" -> "tiempo × " + formatFarmNumber(rankValue.toDouble())
                "additiveYield" -> "+" + formatFarmNumber(rankValue.toDouble()) + " unidades/evento"
                "yieldBonus", "productionRate" -> "+" + formatFarmNumber(rankValue.toDouble() * 100.0) + "%"
                "timeReduction" -> "-" + formatFarmNumber(rankValue.toDouble() * 100.0) + "% tiempo"
                "costMultiplier" -> "coste × " + formatFarmNumber(rankValue.toDouble())
                "multiplier" -> "×" + formatFarmNumber(rankValue.toDouble())
                "cooldown", "flatTimeBonus" -> formatDurationMs(rankValue.toDouble())
                "chance", "dropChance" -> formatFarmNumber(rankValue.toDouble()) + "% probabilidad"
                "xpBonus" -> "+" + formatFarmNumber(rankValue.toDouble() * 100.0) + "% XP"
                else -> formatFarmNumber(rankValue.toDouble())
            }
            else -> when (kind) {
                "aoe" -> "efecto de área por rango"
                "yieldWithDebuff", "growthWithDebuff", "growthWithOilDebuff" -> "buff y debuff combinado"
                "beetleRarity" -> "probabilidades por rareza"
                "frenziedFish" -> "peces extra y probabilidad"
                "doubleNom" -> "comida adicional y coste de ingredientes"
                "stockBonus" -> "aumento de stock"
                else -> "efecto especial; revisar detalle oficial"
            }
        }
        return kind + " · R" + rank + ": " + readable
    }

    private fun nativeFindNamedItem(value: Any?, name: String): Boolean {
        return when (value) {
            is org.json.JSONObject -> {
                val keys = value.keys()
                var found = false
                while (keys.hasNext() && !found) {
                    val key = keys.next()
                    val child = value.opt(key)
                    found = key.equals(name, true) ||
                        (child is String && child.equals(name, true)) ||
                        nativeFindNamedItem(child, name)
                }
                found
            }
            is org.json.JSONArray -> (0 until value.length()).any { nativeFindNamedItem(value.opt(it), name) }
            else -> false
        }
    }

    private fun validateNativeSkillBuild(
        skills: org.json.JSONArray,
        build: org.json.JSONObject,
        totalPoints: Int?
    ): Triple<List<String>, List<String>, Int> {
        val errors = mutableListOf<String>()
        val warnings = mutableListOf<String>()
        val trees = (0 until skills.length()).mapNotNull { skills.optJSONObject(it)?.optString("tree") }
            .filter { it.isNotBlank() }.distinct()
        val upgradePointCosts = mapOf(1 to 1, 2 to 3, 3 to 6)
        val unlocked = mutableMapOf<String, Int>()
        val treeDetails = mutableListOf<String>()
        var pointsUsed = 0
        trees.forEach { tree ->
            val tierOneCosts = (0 until skills.length()).mapNotNull { index ->
                val skill = skills.optJSONObject(index) ?: return@mapNotNull null
                val req = skill.optJSONObject("requirements") ?: return@mapNotNull null
                if (skill.optString("tree") == tree && req.optInt("tier", 1) == 1) req.optInt("points", 0) else null
            }.sorted()
            val thresholdTwo = tierOneCosts.take((tierOneCosts.size + 1) / 2).sum()
            val thresholdThree = tierOneCosts.sum() + 1
            var used = 0
            for (index in 0 until skills.length()) {
                val skill = skills.optJSONObject(index) ?: continue
                if (skill.optString("tree") != tree || build.optInt(skill.optString("name"), 0) <= 0) continue
                val req = skill.optJSONObject("requirements") ?: org.json.JSONObject()
                if (req.optInt("tier", 1) != 3) used += req.optInt("points", 0)
            }
            val available = when {
                used >= thresholdThree -> 3
                used >= thresholdTwo -> 2
                else -> 1
            }
            unlocked[tree] = available
            treeDetails += tree + ": " + used + " puntos de árbol · Tier " + available +
                " (umbral T2 " + thresholdTwo + " / T3 " + thresholdThree + ")"
        }
        for (index in 0 until skills.length()) {
            val skill = skills.optJSONObject(index) ?: continue
            val name = skill.optString("name")
            val rank = build.optInt(name, 0)
            if (rank <= 0) continue
            val req = skill.optJSONObject("requirements") ?: org.json.JSONObject()
            val tier = req.optInt("tier", 1)
            val points = req.optInt("points", 0)
            val upgrade = skill.optJSONObject("upgrade")
            val maxRank = upgrade?.optInt("maxLevel", 1) ?: 1
            pointsUsed += points + maxOf(0, rank - 1) * (upgradePointCosts[tier] ?: 0)
            if (rank > maxRank) errors += name + ": rango superior al máximo " + maxRank + "."
            if (skill.optBoolean("disabled")) errors += name + ": skill deshabilitada."
            if (upgrade == null && rank > 1) errors += name + ": no admite mejoras."
            val available = unlocked[skill.optString("tree")] ?: 1
            if (tier > available) errors += name + ": requiere Tier " + tier + "; el árbol solo desbloquea " + available + "."
            if (rank >= 2) {
                val required = minOf(3, tier + rank - 1)
                if (available < required) errors += name + ": rango " + rank + " requiere desbloquear Tier " + required + "."
            }
            val items = req.optJSONObject("items")
            if (items != null && items.length() > 0) warnings += name + ": revisar materiales (" + farmMapLines(items) + ")."
        }
        if (totalPoints == null) warnings += "Introduce los puntos totales ganados para verificar el presupuesto."
        else if (pointsUsed > totalPoints) errors += "El build consume " + pointsUsed + " puntos, pero solo hay " + totalPoints + "."
        warnings.addAll(treeDetails)
        return Triple(errors, warnings, pointsUsed)
    }

    private fun renderSkillsNftModule() {
        if (!::skillsNftContainer.isInitialized) return
        skillsNftContainer.removeAllViews()
        val catalog = try { readSkillsCatalog() } catch (error: Exception) {
            skillsNftContainer.addView(screenLabel("No se pudo cargar el catálogo oficial de Skills: " + error.message, 13f, 0xFF8B342C.toInt()))
            return
        }
        val boostsCatalog = try { readBoostsCatalog() } catch (error: Exception) {
            skillsNftContainer.addView(screenLabel("No se pudo cargar el catálogo NFT: " + error.message, 13f, 0xFF8B342C.toInt()))
            return
        }
        val skills = catalog.optJSONArray("skills") ?: org.json.JSONArray()
        val boosts = boostsCatalog.optJSONArray("items") ?: org.json.JSONArray()
        val rawFarm = prefs.getString("farm_profile_json", null)
        val farm = rawFarm?.let { try { farmState(org.json.JSONObject(it)) } catch (_: Exception) { null } }
        val bumpkin = farm?.optJSONObject("bumpkin")
        val build = savedSkillBuild(farm)
        val trees = (0 until skills.length()).mapNotNull { skills.optJSONObject(it)?.optString("tree") }
            .filter { it.isNotBlank() }.distinct()
        fun textLine(value: String, size: Float = 12f, color: Int = 0xFFFFEBD0.toInt()) =
            TextView(this).apply {
                text = value
                textSize = size
                setTextColor(color)
                setPadding(0, dp(4), 0, dp(4))
            }
        fun card(title: String): LinearLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(13), dp(12), dp(13), dp(13))
            background = screenCard()
            addView(textLine(title, 16f, 0xFFFFD987.toInt()).apply {
                setTypeface(null, android.graphics.Typeface.BOLD)
            })
            skillsNftContainer.addView(this, LinearLayout.LayoutParams(-1, -2).apply {
                bottomMargin = dp(12)
            })
        }
        fun input(parent: LinearLayout, title: String, initial: String, hintText: String): EditText {
            parent.addView(textLine(title, 12f, 0xFFD0B991.toInt()))
            val edit = EditText(this).apply {
                setSingleLine(true)
                inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_SIGNED
                setTextColor(0xFFFFEBD0.toInt())
                setHintTextColor(0xFFB9A17A.toInt())
                setPadding(dp(10), dp(7), dp(10), dp(7))
                hint = hintText
                if (initial.isNotBlank()) setText(initial)
                background = android.graphics.drawable.GradientDrawable().apply {
                    setColor(0xFF30283A.toInt())
                    cornerRadius = dp(8).toFloat()
                    setStroke(dp(1), 0xFF806344.toInt())
                }
            }
            parent.addView(edit, LinearLayout.LayoutParams(-1, -2))
            return edit
        }

        val skillCard = card("SKILLS · " + skills.length() + " skills / " + trees.size + " árboles")
        val sourceCommit = catalog.optJSONObject("source")?.optString("commit") ?: "sin SHA"
        skillCard.addView(textLine("Fuente oficial sunflower-land/sunflower-land · commit " + sourceCommit.take(10) +
            ". Se importan los rangos de bumpkin.skills al primer uso; el plan se guarda localmente y no modifica la granja."))
        val selectedCount = { (0 until skills.length()).count { idx ->
            val item = skills.optJSONObject(idx) ?: return@count false
            build.optInt(item.optString("name"), 0) > 0
        } }
        skillCard.addView(textLine("Skills registradas en tu build: " + selectedCount(), 13f, 0xFF9AD18D.toInt()))
        val xp = farmNumber(bumpkin?.opt("experience"))
        val ascension = farmNumber(farm?.optJSONObject("island")?.opt("ascensionLevel"))?.toInt() ?: 0
        val inferredPoints = farmNumber(bumpkin?.opt("totalSkillPoints"))
            ?: farmNumber(bumpkin?.opt("skillPoints"))
            ?: if (xp != null && ascension <= 0) bumpkinProgress(xp).first.toDouble() else null
        val pointInput = input(
            skillCard,
            "PUNTOS TOTALES GANADOS (no puntos restantes)",
            prefs.getString("sfl_total_skill_points", null) ?: inferredPoints?.toInt()?.toString().orEmpty(),
            if (ascension > 0) "Ascensión activa: introduce total acumulado" else "Nivel total / puntos acumulados"
        )
        pointInput.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                prefs.edit().putString("sfl_total_skill_points", s?.toString().orEmpty()).apply()
            }
            override fun afterTextChanged(s: android.text.Editable?) {}
        })
        skillCard.addView(textLine("Árbol de Skills", 12f, 0xFFD0B991.toInt()))
        val treeSpinner = Spinner(this).apply {
            adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, trees)
        }
        skillCard.addView(treeSpinner, LinearLayout.LayoutParams(-1, -2))
        val rows = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        skillCard.addView(rows)
        val validation = textLine("Pulsa VALIDAR BUILD para comprobar presupuesto y desbloqueo de tiers.")
        skillCard.addView(validation)

        fun persistBuild() {
            saveSkillBuild(build)
            val count = selectedCount()
            for (childIndex in 0 until skillCard.childCount) {
                val view = skillCard.getChildAt(childIndex)
                if (view is TextView && view.text.toString().startsWith("Skills registradas en tu build:")) {
                    view.text = "Skills registradas en tu build: " + count
                }
            }
        }
        fun renderRows(tree: String) {
            rows.removeAllViews()
            for (index in 0 until skills.length()) {
                val skill = skills.optJSONObject(index) ?: continue
                if (skill.optString("tree") != tree) continue
                val name = skill.optString("name")
                val req = skill.optJSONObject("requirements") ?: org.json.JSONObject()
                val upgrade = skill.optJSONObject("upgrade")
                val effect = upgrade?.optJSONObject("effect")
                val maxRank = upgrade?.optInt("maxLevel", 1) ?: 1
                val rank = build.optInt(name, 0).coerceIn(0, maxRank)
                val line = buildString {
                    append(name).append("\nTier ").append(req.optInt("tier", 1))
                    append(" · ").append(req.optInt("points", 0)).append(" pts")
                    append("\n").append(nativeSkillEffectDescription(effect, if (rank > 0) rank else 1))
                    if (skill.optBoolean("disabled")) append("\nDESHABILITADA")
                }
                val row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER_VERTICAL
                    setPadding(0, dp(4), 0, dp(4))
                }
                row.addView(textLine(line, 10.5f, if (skill.optBoolean("disabled")) 0xFFFF8D82.toInt() else 0xFFFFEBD0.toInt()),
                    LinearLayout.LayoutParams(0, -2, 1f))
                val rankSpinner = Spinner(this)
                rankSpinner.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item,
                    (0..maxRank).map { if (it == 0) "No" else "R" + it })
                rankSpinner.setSelection(rank)
                rankSpinner.isEnabled = !skill.optBoolean("disabled")
                row.addView(rankSpinner, LinearLayout.LayoutParams(dp(72), -2))
                var ignoreFirst = true
                rankSpinner.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
                    override fun onNothingSelected(parent: AdapterView<*>?) {}
                    override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                        if (ignoreFirst) { ignoreFirst = false; return }
                        if (position == 0) build.remove(name) else build.put(name, position)
                        persistBuild()
                    }
                }
                rows.addView(row)
                rows.addView(View(this).apply { setBackgroundColor(0x556B573F) },
                    LinearLayout.LayoutParams(-1, dp(1)))
            }
        }
        treeSpinner.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: AdapterView<*>?) {}
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                renderRows(trees.getOrNull(position) ?: trees.firstOrNull().orEmpty())
            }
        }
        renderRows(trees.firstOrNull().orEmpty())
        skillCard.addView(Button(this).apply {
            text = "VALIDAR BUILD Y PRESUPUESTO"
            isAllCaps = false
            setOnClickListener {
                val total = pointInput.text.toString().trim().toIntOrNull()
                val report = validateNativeSkillBuild(skills, build, total)
                validation.text = buildString {
                    append(if (report.first.isEmpty() && total != null) "BUILD VÁLIDO" else "BUILD PARA REVISAR")
                    append("\nPuntos usados: ").append(report.third)
                    append("\nPuntos restantes: ").append(total?.minus(report.third)?.toString() ?: "sin verificar")
                    if (report.first.isNotEmpty()) append("\n\nERRORES:\n").append(report.first.joinToString("\n"))
                    if (report.second.isNotEmpty()) append("\n\nDESGLOSE POR ÁRBOL / AVISOS:\n").append(report.second.joinToString("\n"))
                }
                saveCalculationAudit(
                    module = "Skills",
                    title = "Validación de build oficial",
                    status = if (report.first.isEmpty() && total != null) "OK" else "INCOMPLETO",
                    inputs = listOf("Puntos ganados: " + (total?.toString() ?: "no introducidos"), "Skills seleccionadas: " + selectedCount(), "Puntos usados: " + report.third),
                    steps = report.second,
                    result = validation.text.toString(),
                    warnings = report.first
                )
            }
        })
        if (farmSkillsAvailable(bumpkin)) skillCard.addView(textLine(
            "Granja conectada: " + (bumpkin?.optJSONObject("skills")?.length() ?: 0) + " skills en el perfil.",
            11f, 0xFF9AD18D.toInt()
        ))

        val nftCard = card("NFT, WEARABLES Y BOOSTS · " + boosts.length() + " objetos")
        nftCard.addView(textLine("Efectos confirmados por objeto. Tener un NFT en inventario no garantiza que el boost esté activo: comprueba que esté equipado, colocado o que cumpla las condiciones."))
        val placed = farm?.optJSONObject("home")?.optJSONObject("collectibles")
        val interior = farm?.optJSONObject("interior")?.optJSONObject("ground")?.optJSONObject("collectibles")
        val equipped = bumpkin?.optJSONObject("equipped")
        for (index in 0 until boosts.length()) {
            val item = boosts.optJSONObject(index) ?: continue
            val name = item.optString("name")
            val quantity = farm?.let { inventoryAmount(it, name) }
            val active = nativeFindNamedItem(equipped, name) || nativeFindNamedItem(placed, name) || nativeFindNamedItem(interior, name)
            val effects = item.optJSONArray("effects") ?: org.json.JSONArray()
            val lines = (0 until effects.length()).mapNotNull { idx ->
                effects.optJSONObject(idx)?.optString("label")?.takeIf { it.isNotBlank() }
            }
            nftCard.addView(textLine(
                name + " · " + item.optString("category") + "\nInventario: " +
                    (quantity?.let { formatFarmNumber(it) } ?: "dato no incluido") + " · " +
                    if (active) "objeto detectado como activo" else "actividad no confirmada",
                12f, if (active) 0xFF9AD18D.toInt() else 0xFFFFEBD0.toInt()
            ))
            lines.forEach { nftCard.addView(textLine("• " + it, 11f, 0xFFD0B991.toInt())) }
        }
        nftCard.addView(textLine("Fuente de boosts: especificación oficial de Ascension Age. Los efectos de XP, stock, cooldown, AoE y condiciones especiales se muestran, pero no se convierten automáticamente en FLOWER/día.", 11f, 0xFFD0B991.toInt()))

        val webCard = card("SIMULADOR COMPLETO DE ROI")
        webCard.addView(textLine("El simulador web permite seleccionar los boosts aplicables, introducir costes elegibles, comisión de isla/VIP/Trading Shrine, ritmo de eventos y horizonte de uso."))
        webCard.addView(Button(this).apply {
            text = "ABRIR SIMULADOR SKILLS + NFT EN WEB"
            isAllCaps = false
            setOnClickListener {
                try {
                    startActivity(android.content.Intent(
                        android.content.Intent.ACTION_VIEW,
                        android.net.Uri.parse("https://onlyfinal.github.io/AlarmaSFL/")
                    ))
                } catch (_: Exception) {
                    Toast.makeText(this@MainActivity, "No se pudo abrir la versión web.", Toast.LENGTH_LONG).show()
                }
            }
        })
        if (farm == null) skillsNftContainer.addView(textLine(
            "Conecta tu Farm ID para importar el build de Skills y detectar objetos del inventario. El planificador también funciona en modo manual.",
            12f, 0xFFFFD987.toInt()
        ))
    }

    private fun farmSkillsAvailable(bumpkin: org.json.JSONObject?): Boolean =
        bumpkin?.optJSONObject("skills")?.length()?.let { it > 0 } ?: false

    private fun renderAnimalProgressionTable() {
        if (!::animalProfitabilityContainer.isInitialized) return
        val animals = AnimalProfitability.animals
        animalProfitabilityContainer.removeAllViews()
        if (animals.isEmpty()) return

        val tabsScroll = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = true
            isFillViewport = false
        }
        val tabs = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        animals.forEachIndexed { index, animal ->
            val selected = index == selectedAnimalIndex
            val button = Button(this).apply {
                text = when (animal.name) {
                    "Gallina" -> "🐔  GALLINA"
                    "Vaca" -> "🐄  VACA"
                    "Oveja" -> "🐑  OVEJA"
                    "Cerdo" -> "🐷  CERDO"
                    else -> animal.name.uppercase(java.util.Locale.ROOT)
                }
                isAllCaps = false
                textSize = 15f
                setTextColor(if (selected) 0xFFFFEBD0.toInt() else 0xFFD0B991.toInt())
                background = android.graphics.drawable.GradientDrawable().apply {
                    setColor(if (selected) 0xFF65472F.toInt() else 0xFF30283A.toInt())
                    cornerRadius = dp(11).toFloat()
                    setStroke(dp(1), if (selected) 0xFFD5A85F.toInt() else 0xFF665343.toInt())
                }
                setPadding(dp(13), dp(8), dp(13), dp(8))
                setOnClickListener {
                    selectedAnimalIndex = index
                    animalTableSortColumn = 11
                    animalTableDescending = true
                    renderAnimalProgressionTable()
                }
            }
            tabs.addView(button, LinearLayout.LayoutParams(-2, dp(50)).apply {
                rightMargin = dp(7)
            })
        }
        tabsScroll.addView(tabs)
        animalProfitabilityContainer.addView(tabsScroll, LinearLayout.LayoutParams(-1, -2).apply {
            bottomMargin = dp(10)
        })

        val animal = animals[selectedAnimalIndex.coerceIn(0, animals.lastIndex)]
        val animalHeader = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(8), dp(12), dp(8))
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(0xFF49362D.toInt())
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), 0xFF8A6B4B.toInt())
            }
        }
        val animalImage = ImageView(this).apply {
            scaleType = ImageView.ScaleType.FIT_CENTER
            adjustViewBounds = true
            contentDescription = animal.name
        }
        animalHeader.addView(animalImage, LinearLayout.LayoutParams(dp(72), dp(72)).apply {
            marginEnd = dp(12)
        })
        OfficialSflAssets.loadImage(this, OfficialSflAssets.animalImageUrl(animal.name), animalImage, null, 128)
        val animalInfo = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        animalInfo.addView(screenLabel(animal.name.uppercase(java.util.Locale.ROOT), 21f, 0xFFFFD987.toInt(), true))
        animalInfo.addView(screenLabel(
            "${animal.building} · Nivel Bumpkin ${animal.unlockLevel} · ${animal.purchaseCoins} Coins",
            14f, 0xFFD0B991.toInt()
        ))
        animalInfo.addView(screenLabel(
            "Cada fila representa la subida de un nivel. La producción es base; no se inventan boosts.",
            13f, 0xFFD0B991.toInt()
        ))
        animalHeader.addView(animalInfo, LinearLayout.LayoutParams(0, -2, 1f))
        animalProfitabilityContainer.addView(animalHeader, LinearLayout.LayoutParams(-1, -2).apply {
            bottomMargin = dp(10)
        })

        val fee = currentFarmSaleFee()
        val rows = AnimalProgressionData.levels(animal.name).map { level ->
            val foodsWithCost = level.foods.mapNotNull { food ->
                val cost = animalFoodReferenceCost(animal.name, food.name) ?: return@mapNotNull null
                Triple(food, cost, cost / food.xpPerPortion.toDouble())
            }
            val liveFoodsWithCost = level.foods.mapNotNull { food ->
                val cost = animalFoodP2pCost(animal.name, food.name) ?: return@mapNotNull null
                Triple(food, cost, cost / food.xpPerPortion.toDouble())
            }
            val favorite = level.foods.firstOrNull { it.favorite }
            val cheapest = foodsWithCost.minByOrNull { it.third }
            val cheapestLive = liveFoodsWithCost.minByOrNull { it.third }
            val referenceFeedCost = cheapest?.let { it.second * it.first.portions }
            val liveFeedCost = cheapestLive?.let { it.second * it.first.portions }
            val alternatives = level.foods.filter { !it.favorite }.joinToString("\n") {
                "${it.name}: ${it.xpPerPortion} XP · ×${formatTableNumber(it.portions, 1)}"
            }
            val productText = level.produce.joinToString(" + ") {
                "${it.name} ×${formatTableNumber(it.quantity, 1)}"
            }.ifBlank { "Sin producción indicada" }

            var grossProductValue: Double? = 0.0
            for (product in level.produce) {
                val item = findWidgetMarketItem(product.name)
                val unitPrice = item?.let { marketPriceFor(it) }
                if (unitPrice == null) {
                    grossProductValue = null
                    break
                }
                grossProductValue = (grossProductValue ?: 0.0) + product.quantity * unitPrice
            }
            val netProductValue = if (grossProductValue != null && fee != null) {
                grossProductValue * (1.0 - fee.rate)
            } else null
            val gain = if (netProductValue != null && liveFeedCost != null) netProductValue - liveFeedCost else null
            val favoriteText = favorite?.let { "${it.name}\n${it.xpPerPortion} XP/porción" } ?: "Sin dato"
            val cheapestText = cheapest?.let { it.first.name } ?: "Sin coste"
            val cheapestPortions = cheapest?.let { formatTableNumber(it.first.portions, 1) } ?: "—"
            val foodCostText = liveFeedCost?.let { "${formatTableNumber(it)} FLOWER" } ?: "Sin floor P2P verificado"
            val referenceFoodCostText = referenceFeedCost?.let { "${formatTableNumber(it)} FLOWER" } ?: "Pendiente"
            val valueText = netProductValue?.let { "${formatTableNumber(it)} FLOWER" } ?: "Sin precio P2P/comisión"
            val gainText = gain?.let { (if (it >= 0) "+" else "") + formatTableNumber(it) + " FLOWER" } ?: "Pendiente"

            SortableTableRow(
                cells = listOf(
                    "${level.level - 1} → ${level.level}",
                    level.xp.toString(),
                    level.cumulativeXp.toString(),
                    favoriteText,
                    alternatives.ifBlank { "—" },
                    cheapestText,
                    cheapestPortions,
                    referenceFoodCostText,
                    foodCostText,
                    productText,
                    valueText,
                    gainText,
                    gainText
                ),
                sortValues = listOf(
                    level.level.toDouble(), level.xp.toDouble(), level.cumulativeXp.toDouble(),
                    favorite?.xpPerPortion?.toDouble(), null, cheapest?.third,
                    cheapest?.first?.portions, referenceFeedCost, liveFeedCost, level.produce.sumOf { it.quantity },
                    netProductValue, gain, gain
                )
            )
        }

        animalProfitabilityContainer.addView(screenLabel(
            "Coste ref. = datos históricos por ración; coste feed P2P = receta/ingrediente disponible valorado con floor unitario verificado. Si falta una cotización, queda pendiente. Ganancia usa solo el coste P2P actual y el producto neto tras la comisión.",
            13f, 0xFFD0B991.toInt()
        ))
        renderSortableTable(
            animalProfitabilityContainer,
            listOf(
                "Nivel", "XP", "XP acumulada", "Comida favorita",
                "Otras comidas y raciones", "Más barata (ref.)", "Raciones",
                "Coste ref.", "Coste feed P2P", "Produce", "Valor neto", "Ganancia", "Ganancia / 24 h"
            ),
            listOf(90, 75, 110, 150, 205, 135, 90, 115, 130, 155, 125, 130, 145),
            rows,
            animalTableSortColumn,
            animalTableDescending,
            setOf(0, 1, 2, 3, 6, 7, 8, 10, 11, 12)
        ) { column, descending ->
            animalTableSortColumn = column
            animalTableDescending = descending
        }
        renderFarmAnimalRoster()
    }


    /** Adds every individual farm animal returned by the profile API, not just
     * the four reference species used in the feeding/profitability calculator. */
    private fun renderFarmAnimalRoster() {
        if (!::animalProfitabilityContainer.isInitialized) return
        val section = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12), dp(10), dp(12), dp(12))
            background = screenCard()
        }
        section.addView(screenLabel("TUS ANIMALES Y COLMENAS", 17f, 0xFFFFD987.toInt(), true))
        val raw = prefs.getString("farm_profile_json", null)
        if (raw.isNullOrBlank()) {
            section.addView(screenLabel(
                "Conecta tu granja para mostrar todos los animales y sus datos individuales.",
                13f, 0xFFD0B991.toInt()
            ))
            animalProfitabilityContainer.addView(section, LinearLayout.LayoutParams(-1, -2).apply {
                topMargin = dp(12)
            })
            return
        }

        val response = try { org.json.JSONObject(raw) } catch (_: Exception) { org.json.JSONObject() }
        val farm = farmState(response)
        var totalAnimals = 0
        val buildings = listOf(
            "Gallinero" to "henHouse",
            "Granero · vacas y ovejas" to "barn",
            "Porqueriza" to "pigpen"
        )

        buildings.forEach { (buildingLabel, buildingKey) ->
            val building = farm.optJSONObject(buildingKey)
            val animalMap = building?.optJSONObject("animals")
            val animalIds = animalMap?.keys()?.asSequence()?.toList()?.sorted().orEmpty()
            val level = farmNumber(building?.opt("level"))
            val heading = buildingLabel + " · " + animalIds.size + " animales" +
                (level?.let { " · nivel " + formatFarmNumber(it) } ?: "")
            section.addView(screenLabel(heading, 14f, 0xFFD0B991.toInt(), true))
            if (animalIds.isEmpty()) {
                section.addView(screenLabel("Sin animales registrados o el perfil no incluye el detalle.", 12f, 0xFFD0B991.toInt()))
            } else {
                animalIds.forEach { animalId ->
                    val animal = animalMap?.optJSONObject(animalId) ?: return@forEach
                    totalAnimals++
                    val rawType = animal.optString("type").takeIf { it.isNotBlank() } ?: "Animal"
                    val name = when (rawType.lowercase(java.util.Locale.ROOT)) {
                        "chicken", "hen", "gallina" -> "Gallina"
                        "cow", "vaca" -> "Vaca"
                        "sheep", "oveja" -> "Oveja"
                        "pig", "cerdo" -> "Cerdo"
                        else -> rawType
                    }
                    val details = mutableListOf<String>()
                    animal.optString("state").takeIf { it.isNotBlank() }?.let { details += "Estado: " + it }
                    farmNumber(animal.opt("experience"))?.let { details += "XP: " + formatFarmNumber(it) }
                    farmNumber(animal.opt("baseDurationMs"))?.takeIf { it > 0.0 }?.let {
                        details += "Descanso calculado: " + formatDurationMs(it)
                    }
                    val animalState = animal.optString("state")
                    val awakeAt = farmNumber(animal.opt("awakeAt"))?.toLong()
                    if (animalState == "ready") {
                        details += "Listo para reclamar"
                    } else if (awakeAt != null && awakeAt > 0L) {
                        details += "Próximo despertar: " + farmRemaining(awakeAt)
                    } else {
                        details += "Próximo despertar: no expuesto"
                    }
                    animal.optJSONObject("feedBuff")?.optString("name")
                        ?.takeIf { it.isNotBlank() }?.let { details += "Alimento: " + it }
                    farmNumber(animal.optJSONObject("mud")?.opt("harvestsRemaining"))?.let {
                        details += "Cargas de barro: " + formatFarmNumber(it)
                    }

                    val row = LinearLayout(this).apply {
                        orientation = LinearLayout.HORIZONTAL
                        gravity = Gravity.CENTER_VERTICAL
                        setPadding(0, dp(5), 0, dp(5))
                    }
                    val icon = ImageView(this).apply {
                        scaleType = ImageView.ScaleType.FIT_CENTER
                        contentDescription = name
                    }
                    row.addView(icon, LinearLayout.LayoutParams(dp(42), dp(42)).apply {
                        marginEnd = dp(9)
                    })
                    OfficialSflAssets.loadImage(this, OfficialSflAssets.animalImageUrl(rawType), icon, null, 72)
                    val text = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
                    text.addView(screenLabel(name + " · #" + animalId, 14f, 0xFFFFEBD0.toInt(), true))
                    text.addView(screenLabel(details.joinToString(" · ").ifBlank { "Datos individuales incompletos" }, 12f, 0xFFD0B991.toInt()))
                    row.addView(text, LinearLayout.LayoutParams(0, -2, 1f))
                    section.addView(row)
                }
            }
        }

        val beehives = farm.optJSONObject("beehives")
        val hiveMap = beehives?.optJSONObject("hives") ?: beehives
        val hiveIds = hiveMap?.keys()?.asSequence()?.toList()?.sorted().orEmpty()
        section.addView(screenLabel("Abejas · " + hiveIds.size + " colmenas", 14f, 0xFFD0B991.toInt(), true))
        if (hiveIds.isEmpty()) {
            section.addView(screenLabel("Sin colmenas registradas.", 12f, 0xFFD0B991.toInt()))
        } else {
            hiveIds.forEach { hiveId ->
                val hive = hiveMap?.optJSONObject(hiveId) ?: return@forEach
                val honeyWorkMs = farmNumber(hive.optJSONObject("honey")?.opt("produced"))
                val honeyBaseEquivalent = honeyWorkMs?.div(86_400_000.0)
                val flowers = hive.optJSONArray("flowers")?.length() ?: 0
                val swarm = hive.optBoolean("swarm")
                section.addView(screenLabel(
                    "🐝 Colmena #" + hiveId +
                        " · Honey base equivalente: " + (honeyBaseEquivalent?.let { formatFarmNumber(it) } ?: "sin dato") +
                        " · progreso normalizado: " + (honeyBaseEquivalent?.let { formatFarmNumber((it.coerceAtMost(1.0) * 100.0)) + "%" } ?: "—") +
                        " · flores conectadas: " + flowers +
                        " · enjambre: " + if (swarm) "activo" else "no",
                    13f, 0xFFFFEBD0.toInt()
                ))
            }
        }

        section.addView(screenLabel(
            "Total de animales individuales: " + totalAnimals +
                ". Las colmenas se muestran aparte porque producen miel y no usan las raciones de los cuatro animales de granja. El progreso de Honey se normaliza dividiendo honey.produced entre 86.400.000 ms; flores, tasas dinámicas y clima pueden alterar la hora real de cosecha.",
            12f, 0xFFD0B991.toInt()
        ))
        applyReadableTheme(section)
        animalProfitabilityContainer.addView(section, LinearLayout.LayoutParams(-1, -2).apply {
            topMargin = dp(12)
        })
    }

    private fun refreshCropTable() {
        if (!::cropTableContainer.isInitialized) return
        val fee = currentFarmSaleFee()
        val response = prefs.getString("farm_profile_json", null)?.let {
            try { org.json.JSONObject(it) } catch (_: Exception) { null }
        }
        val farm = response?.let(::farmState)
        val skills = farm?.optJSONObject("bumpkin")?.optJSONObject("skills")
        fun rank(name: String): Int = (farmNumber(skills?.opt(name))?.toInt() ?: 0).coerceIn(0, 3)
        val rows = cropGrowthReferences.map { crop ->
            val item = findWidgetMarketItem(crop.name)
            val price = item?.let { marketPriceFor(it) }
            val green = rank("Green Thumb")
            val strong = if (crop.tier == "A") rank("Strong Roots") else 0
            var seconds = crop.timeSeconds.toDouble()
            if (green > 0) seconds *= listOf(.95, .94, .925)[green - 1]
            if (strong > 0) seconds *= listOf(.9, .875, .85)[strong - 1]
            val harvests = kotlin.math.floor(86_400.0 / seconds).toInt()
            var yield = 1.0
            fun addSkill(name: String, values: List<Double>, applies: Boolean) {
                val level = rank(name)
                if (level > 0 && applies) yield += values[level - 1]
            }
            addSkill("Young Farmer", listOf(.1, .125, .15), crop.tier == "B")
            addSkill("Experienced Farmer", listOf(.1, .125, .15), crop.tier == "M")
            addSkill("Old Farmer", listOf(.1, .125, .15), crop.tier == "A")
            val acre = rank("Acre Farm")
            if (acre > 0 && crop.tier != "I") yield += if (crop.tier == "A") listOf(1.0, 1.4, 1.8)[acre - 1] else -listOf(.5, .6, .7)[acre - 1]
            val hectare = rank("Hectare Farm")
            if (hectare > 0 && crop.tier != "I") yield += if (crop.tier == "A") -listOf(.5, .6, .7)[hectare - 1] else listOf(1.0, 1.4, 1.8)[hectare - 1]
            yield = yield.coerceAtLeast(0.0)
            val seedCost = ProductionProfitability.cropSeedPrice(crop.name)
            val units = harvests * yield
            val netPerUnit = if (price != null && fee != null) price * (1.0 - fee.rate) else null
            val seedTotal = if (crop.tier != "I" && crop.availability == "Disponible" && seedCost != null) harvests * seedCost else null
            val sales = if (crop.tier != "I" && crop.availability == "Disponible" && netPerUnit != null) units * netPerUnit else null
            val profit = if (sales != null && seedTotal != null) sales - seedTotal else null
            val status = when {
                crop.availability != "Disponible" -> crop.availability
                crop.tier == "I" -> "Invernadero · ver costes de Oil"
                price == null -> "P2P sin floor"
                fee == null -> "Carga tu granja"
                seedCost == null -> "Semilla sin referencia"
                else -> "Proyección base + skills"
            }
            SortableTableRow(
                cells = listOf(
                    crop.name, crop.tier, formatDurationMs(seconds * 1000.0), harvests.toString(),
                    price?.let { "${formatTableNumber(it)} FLOWER" } ?: "Sin floor",
                    netPerUnit?.let { "${formatTableNumber(it)} FLOWER" } ?: "Pendiente",
                    if (crop.tier == "I") "1 base" else formatFarmNumber(yield),
                    if (crop.tier == "I") "Ver invernadero" else formatFarmNumber(units),
                    seedTotal?.let { "${formatTableNumber(it)} FLOWER" } ?: if (crop.tier == "I") "Separado" else "Pendiente",
                    profit?.let { "${formatTableNumber(it)} FLOWER" } ?: if (crop.tier == "I") "Ver informe" else "Pendiente",
                    status
                ),
                sortValues = listOf(null, null, seconds, harvests.toDouble(), price, netPerUnit, yield, units, seedTotal, profit, null),
                imageUrls = mapOf(0 to (OfficialSflAssets.cropImageUrl(crop.name) ?: "")).filterValues { it.isNotBlank() }
            )
        }
        renderSortableTable(
            cropTableContainer,
            listOf(
                "Cultivo", "Grupo", "Tiempo + skills", "Cosechas / 24 h", "Floor P2P / ud.",
                "Neto / ud.", "Unidades / cosecha", "Unidades / 24 h", "Semillas / 24 h", "Margen FLOWER / 24 h", "Estado"
            ),
            listOf(145, 65, 115, 110, 125, 115, 125, 115, 125, 145, 165),
            rows,
            cropTableSortColumn.coerceIn(0, 10),
            cropTableDescending,
            setOf(2, 3, 4, 5, 6, 7, 8, 9)
        ) { column, descending ->
            cropTableSortColumn = column
            cropTableDescending = descending
        }
    }

    private fun buildHomePage(): View {
        val scroll = ScrollView(this).apply { setBackgroundColor(0xFFF1E8D2.toInt()) }
        val body = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(18), dp(18), dp(28))
        }
        body.addView(screenLabel("🌻  ALARMA SFL", 27f, 0xFF294B32.toInt(), true))
        body.addView(screenLabel("Tu mercado y tu granja, organizados en un solo lugar.", 13f, 0xFF71806B.toInt()))
        val farmCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(15), dp(12), dp(15), dp(14))
            background = screenCard()
        }
        farmCard.addView(screenLabel("TU GRANJA", 12f, 0xFF71806B.toInt(), true))
        homeBumpkinImage = ImageView(this).apply {
            scaleType = ImageView.ScaleType.FIT_CENTER
            contentDescription = "Tu Bumpkin de Sunflower Land"
            visibility = View.GONE
            setBackgroundColor(0xFF292238.toInt())
        }
        farmCard.addView(homeBumpkinImage, LinearLayout.LayoutParams(dp(96), dp(96)).apply {
            bottomMargin = dp(8)
        })
        homeFarmSummary = screenLabel("Conecta tu Farm ID para personalizar la aplicación.", 16f, 0xFF294B32.toInt(), true)
        farmCard.addView(homeFarmSummary)
        homeFarmIdInput = EditText(this).apply {
            hint = "Introduce tu Farm ID"
            inputType = android.text.InputType.TYPE_CLASS_NUMBER
            setSingleLine(true)
            textSize = 15f
            setTextColor(0xFF263B2D.toInt())
            setHintTextColor(0xFF8B927E.toInt())
            setPadding(dp(12), dp(9), dp(12), dp(9))
            background = screenCard()
            setText(prefs.getString("farm_id", "") ?: "")
        }
        farmCard.addView(homeFarmIdInput, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(8) })
        farmCard.addView(Button(this).apply {
            text = "CONECTAR MI GRANJA"
            isAllCaps = false
            setOnClickListener {
                val id = homeFarmIdInput.text.toString().trim()
                if (!id.matches(Regex("[0-9]{1,24}"))) {
                    Toast.makeText(this@MainActivity, "Introduce un Farm ID numérico válido.", Toast.LENGTH_LONG).show()
                } else connectFarm(id)
            }
        })
        body.addView(farmCard, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(14) })

        homeFarmAssets = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(15), dp(12), dp(15), dp(14))
            background = screenCard()
            visibility = View.GONE
        }
        body.addView(homeFarmAssets, LinearLayout.LayoutParams(-1, -2).apply {
            bottomMargin = dp(14)
        })

        val updateCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(15), dp(12), dp(15), dp(12))
            background = screenCard()
        }
        updateCard.addView(screenLabel("ESTADO DEL MERCADO", 12f, 0xFF71806B.toInt(), true))
        updateCard.addView(screenLabel("Plaza P2P y Sequence siguen disponibles. Las alarmas y el widget continúan actualizándose en segundo plano.", 13f))
        updateCard.addView(Button(this).apply {
            text = "ABRIR MERCADO"
            isAllCaps = false
            setOnClickListener { switchTab?.invoke(1) }
        })
        body.addView(updateCard, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(14) })

        val toolsCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(15), dp(12), dp(15), dp(12))
            background = screenCard()
        }
        toolsCard.addView(screenLabel("HERRAMIENTAS", 12f, 0xFF71806B.toInt(), true))
        toolsCard.addView(screenLabel("Configura las alarmas, el widget y calcula el precio mínimo de reventa.", 13f))
        toolsCard.addView(Button(this).apply {
            text = "ABRIR HERRAMIENTAS"
            isAllCaps = false
            setOnClickListener { switchTab?.invoke(3) }
        })
        body.addView(toolsCard)
        body.addView(screenLabel("Sin cuenta adicional. El Farm ID se guarda en este dispositivo y se puede cambiar o borrar.", 11f, 0xFF71806B.toInt()))
        scroll.addView(body)
        return scroll
    }


    private fun watchedMarketKeys(): MutableSet<String> {
        return prefs.getStringSet("marketplace_watchlist", emptySet())?.toMutableSet() ?: mutableSetOf()
    }

    private fun updateMarketWatchSummary() {
        if (!::marketWatchSummary.isInitialized) return
        marketWatchSummary.text = "Seguimiento prioritario: ${watchedMarketKeys().size}/30 objetos"
    }

    private fun toggleMarketWatch(item: MarketplaceItem) {
        val collection = item.collection.lowercase(java.util.Locale.ROOT)
        val watchable = collection in setOf("collectibles", "wearables", "resources")
        if (!watchable) {
            Toast.makeText(this, "Este objeto no se puede consultar en el mercado.", Toast.LENGTH_SHORT).show()
            return
        }

        val keys = watchedMarketKeys()
        val added = if (keys.contains(item.key)) {
            keys.remove(item.key)
            false
        } else {
            if (keys.size >= 30) {
                Toast.makeText(this, "Puedes seguir como máximo 30 objetos.", Toast.LENGTH_LONG).show()
                return
            }
            keys.add(item.key)
            true
        }
        prefs.edit().putStringSet("marketplace_watchlist", HashSet(keys)).apply()
        updateMarketWatchSummary()
        refreshMarketItems()
        SflWork.refreshNow(this)
        Toast.makeText(
            this,
            if (added) "Añadido al seguimiento prioritario." else "Quitado del seguimiento.",
            Toast.LENGTH_SHORT
        ).show()
    }

    private fun buildMarketPage(): View {
        // ListView fuera de ScrollView: recicla las filas y solo mantiene en memoria
        // las tarjetas visibles, evitando construir todo el catálogo simultáneamente.
        val page = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(0xFFF1E8D2.toInt())
            setPadding(dp(16), dp(12), dp(16), 0)
        }
        val marketHeader = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(15), dp(12), dp(15), dp(12))
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(0xFF355B3E.toInt())
                cornerRadius = dp(15).toFloat()
                setStroke(dp(1), 0xFFB78D50.toInt())
            }
            addView(TextView(this@MainActivity).apply {
                text = "MERCADO"
                textSize = 21f
                setTypeface(null, android.graphics.Typeface.BOLD)
                setTextColor(0xFFFFF5DF.toInt())
            })
            addView(TextView(this@MainActivity).apply {
                text = "Explora los objetos por categoría. Toca uno para añadirlo al seguimiento prioritario."
                textSize = 12f
                setTextColor(0xFFD9E2C9.toInt())
                setPadding(0, dp(4), 0, 0)
            })
        }
        page.addView(marketHeader, LinearLayout.LayoutParams(-1, -2).apply {
            bottomMargin = dp(9)
        })
        marketWatchSummary = screenLabel("", 11f, 0xFF47764A.toInt(), true)
        updateMarketWatchSummary()
        page.addView(marketWatchSummary)
        marketSearch = EditText(this).apply {
            hint = "Buscar objeto..."
            setSingleLine(true)
            textSize = 15f
            setTextColor(0xFF263B2D.toInt())
            setHintTextColor(0xFF8B927E.toInt())
            setPadding(dp(12), dp(8), dp(12), dp(8))
            background = screenCard()
            addTextChangedListener(object : android.text.TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                    pendingMarketSearch?.let { marketSearchHandler.removeCallbacks(it) }
                    pendingMarketSearch = Runnable { refreshMarketItems() }
                    marketSearchHandler.postDelayed(pendingMarketSearch!!, 180L)
                }
                override fun afterTextChanged(s: android.text.Editable?) {}
            })
        }
        page.addView(marketSearch, LinearLayout.LayoutParams(-1, -2).apply {
            topMargin = dp(6); bottomMargin = dp(8)
        })

        val categoryScroll = HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false }
        val categoryRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        marketCategoryButtons.clear()
        MarketplaceCatalog.categories.forEach { category ->
            val chip = Button(this).apply {
                text = category
                textSize = 11f
                isAllCaps = false
                setPadding(dp(10), dp(5), dp(10), dp(5))
                setOnClickListener {
                    selectedMarketCategory = category
                    updateMarketChips()
                    refreshMarketItems()
                }
            }
            marketCategoryButtons[category] = chip
            categoryRow.addView(chip, LinearLayout.LayoutParams(-2, dp(42)).apply {
                rightMargin = dp(6)
            })
        }
        categoryScroll.addView(categoryRow)
        page.addView(categoryScroll, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(6) })

        marketList = ListView(this).apply {
            divider = android.graphics.drawable.ColorDrawable(0x00000000)
            dividerHeight = dp(7)
            cacheColorHint = 0x00000000
            setBackgroundColor(0xFF2D211D.toInt())
            clipToPadding = false
            setPadding(0, dp(2), 0, dp(12))
            onItemClickListener = AdapterView.OnItemClickListener { _, _, position, _ ->
                val item = adapter?.getItem(position) as? MarketplaceItem ?: return@OnItemClickListener
                val tracked = watchedMarketKeys().contains(item.key)
                val message = buildString {
                    append("Categoría: ").append(item.category.title).append("\\n")
                    append("Clave: ").append(item.key).append("\\n")
                    append("Última venta completada verificada: ").append(marketPriceFor(item)?.let { fmt(it) + " FLOWER" } ?: "No disponible")
                    append("\\n\\n")
                    append(if (tracked) "Este objeto está en tu seguimiento prioritario." else "Puedes añadirlo al seguimiento prioritario.")
                }
                val collection = item.collection.lowercase(java.util.Locale.ROOT)
                val canTrack = collection in setOf("collectibles", "wearables", "resources")
                val dialog = android.app.AlertDialog.Builder(this@MainActivity)
                    .setTitle(item.name)
                    .setMessage(message)
                    .setNegativeButton("Cerrar", null)
                if (canTrack) {
                    dialog.setPositiveButton(if (tracked) "Quitar seguimiento" else "Añadir a seguimiento") { _, _ ->
                        toggleMarketWatch(item)
                    }
                }
                dialog.show()
            }
        }
        marketEmptyView = TextView(this).apply {
            textSize = 13f
            setTextColor(0xFF71806B.toInt())
            gravity = Gravity.CENTER
            setPadding(dp(20), dp(24), dp(20), dp(24))
        }
        marketList.emptyView = marketEmptyView
        val marketContainer = FrameLayout(this).apply { setBackgroundColor(0xFF2D211D.toInt()) }
        marketContainer.addView(marketList, FrameLayout.LayoutParams(-1, -1))
        marketContainer.addView(marketEmptyView, FrameLayout.LayoutParams(-1, -1))
        val refreshFab = TextView(this).apply {
            text = "↻"
            textSize = 29f
            gravity = Gravity.CENTER
            setTextColor(0xFFFFF8E9.toInt())
            contentDescription = "Actualizar precios"
            elevation = dp(8).toFloat()
            background = android.graphics.drawable.GradientDrawable().apply {
                shape = android.graphics.drawable.GradientDrawable.OVAL
                setColor(0xFF47764A.toInt())
                setStroke(dp(2), 0xFFFFD987.toInt())
            }
            setOnClickListener {
                saveMarket()
                SflWork.refreshNow(this@MainActivity)
                Toast.makeText(this@MainActivity, "Actualización de precios solicitada", Toast.LENGTH_SHORT).show()
            }
        }
        marketContainer.addView(refreshFab, FrameLayout.LayoutParams(dp(58), dp(58), Gravity.BOTTOM or Gravity.END).apply {
            rightMargin = dp(18)
            bottomMargin = dp(18)
        })
        page.addView(marketContainer, LinearLayout.LayoutParams(-1, 0, 1f))
        updateMarketChips()
        return page
    }

    private fun updateMarketChips() {
        if (marketCategoryButtons.isEmpty()) return
        marketCategoryButtons.forEach { (name, button) ->
            val selected = name == selectedMarketCategory
            button.background = android.graphics.drawable.GradientDrawable().apply {
                setColor(if (selected) 0xFF47764A.toInt() else 0xFF49362D.toInt())
                cornerRadius = dp(18).toFloat()
                setStroke(dp(1), if (selected) 0xFFD5A85F.toInt() else 0xFF8A6B4B.toInt())
            }
            button.setTextColor(if (selected) 0xFFFFEBD0.toInt() else 0xFFD0B991.toInt())
        }
    }

    private fun marketPriceFor(item: MarketplaceItem): Double? {
        // Calculator and alert prices must be based on verified completed sales.
        // Ignore preferences written by older floor-based versions.
        val latestMetricActive = prefs.getString("p2p_reference_metric", "") ==
            "resource floor per unit / latest completed sale in FLOWER"
        val stored = if (latestMetricActive) {
            prefs.getString(SflData.priceKey("p2p", item.name), null)?.toDoubleOrNull()
                ?: prefs.getString(SflData.priceKey("p2p", item.key), null)?.toDoubleOrNull()
        } else null
        val isResource = item.collection.equals("resources", ignoreCase = true)
        return if (isResource) {
            if (latestMetricActive && prefs.getInt("p2p_floor_calculation_version", 0) == 2) {
                stored?.takeIf { it > 0.0 }
            } else null
        } else {
            stored?.takeIf { it > 0.0 } ?: item.latest?.takeIf { it > 0.0 }
        }
    }

    /**
     * Catalogue metadata is fetched only when its structural version changes.
     * Regular 15-minute price refreshes download only the compact prices map.
     */
    private fun refreshMarketplaceCatalogIfNeeded(force: Boolean = false) {
        if (currentMarket() != "p2p" || marketCatalogLoading) return
        val now = System.currentTimeMillis()
        if (!force && now - marketCatalogLastCheckAt < 5 * 60 * 1000L) return
        marketCatalogLastCheckAt = now
        marketCatalogLoading = true

        Thread {
            var connection: java.net.HttpURLConnection? = null
            try {
                fun requestJson(endpoint: String, timeoutMs: Int): org.json.JSONObject {
                    var request: java.net.HttpURLConnection? = null
                    try {
                        request = (java.net.URL(endpoint).openConnection() as java.net.HttpURLConnection).apply {
                            connectTimeout = 8000
                            readTimeout = timeoutMs
                            requestMethod = "GET"
                            setRequestProperty("Accept", "application/json")
                            setRequestProperty("User-Agent", "AlarmaSFL-Android/1.5.6")
                            setRequestProperty("Connection", "close")
                        }
                        val code = request.responseCode
                        if (code !in 200..299) throw IllegalStateException("HTTP $code")
                        return org.json.JSONObject(request.inputStream.bufferedReader().use { it.readText() })
                    } finally {
                        request?.disconnect()
                    }
                }

                val versionResponse = requestJson(
                    "https://alarmasfl.finalshadovv.workers.dev/v1/marketplace/version?refresh=unit-floor-v3",
                    10000
                )
                if (versionResponse.optString("market") != "p2p") {
                    throw IllegalStateException("Respuesta de versión de catálogo no válida")
                }
                val version = versionResponse.optString("catalog_version")
                if (version.isBlank()) throw IllegalStateException("El servidor no devolvió la versión del catálogo")

                val storedVersion = prefs.getString("marketplace_catalog_version", "") ?: ""
                val storedCatalog = prefs.getString("marketplace_catalog", "[]") ?: "[]"
                if (force || version != storedVersion || storedCatalog == "[]") {
                    val catalogResponse = requestJson(
                        "https://alarmasfl.finalshadovv.workers.dev/v1/marketplace/current?refresh=unit-floor-v3",
                        20000
                    )
                    if (catalogResponse.optString("market") != "p2p") {
                        throw IllegalStateException("El servidor devolvió otro mercado")
                    }
                    val items = catalogResponse.optJSONArray("items")
                        ?: throw IllegalStateException("El catálogo no contiene objetos")
                    prefs.edit()
                        .putString("marketplace_catalog", items.toString())
                        .putString("marketplace_catalog_version", version)
                        .putLong("marketplace_catalog_saved_at", System.currentTimeMillis())
                        .remove("marketplace_catalog_error")
                        .apply()
                    runOnUiThread { refreshMarketItems() }
                }
            } catch (error: Exception) {
                prefs.edit().putString(
                    "marketplace_catalog_error",
                    error.message ?: "No se pudo actualizar el catálogo"
                ).apply()
            } finally {
                marketCatalogLoading = false
            }
        }.start()
    }

    private fun refreshMarketItems() {
        if (!::marketList.isInitialized) return
        val marketSource = currentMarket()
        val tradeResources = MarketplaceCatalog.tradeResourceNames(this)
        val marketItems = if (marketSource == "p2p") {
            val remoteCatalog = MarketplaceCatalog.read(
                this,
                prefs.getString("marketplace_catalog", "[]") ?: "[]",
                tradeResources
            )
            // Resources and all 274 saleable NFT identities are bundled locally.
            // The remote catalogue only enriches those rows with current prices.
            val localCatalog = MarketplaceCatalog.fromOfficialResources(this) +
                MarketplaceCatalog.fromOfficialNfts(this)
            val merged = linkedMapOf<String, MarketplaceItem>()
            for (item in localCatalog) {
                merged[item.key] = item.copy(referencePrice = marketPriceFor(item))
            }
            // Remote rows replace local identities when available, but are not
            // required for names or artwork to appear in the list.
            for (item in remoteCatalog) {
                merged[item.key] = item.copy(referencePrice = marketPriceFor(item))
            }
            merged.values.sortedWith(
                compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(java.util.Locale.ROOT) })
            )
        } else {
            MarketplaceCatalog.fromLegacyPrices(
                crops.associateWith { name ->
                    prefs.getString(SflData.priceKey(marketSource, name), null)?.toDoubleOrNull() ?: Double.NaN
                }.filterValues { it.isFinite() }
            )
        }

        val query = marketSearch.text.toString().trim().lowercase(java.util.Locale.ROOT)
        val widgetOptionsSignature = marketItems.joinToString("|") { it.key }
        if (widgetOptionsSignature != widgetOptionsLastSignature) {
            widgetOptionsLastSignature = widgetOptionsSignature
            updateWidgetItemOptions(marketItems)
        }
        val filtered = marketItems.filter { item ->
            item.category.title == selectedMarketCategory &&
                (query.isBlank() || item.name.lowercase(java.util.Locale.ROOT).contains(query))
        }
        val watchedKeys = watchedMarketKeys()

        val adapter = object : ArrayAdapter<MarketplaceItem>(this, 0, filtered) {
            override fun getView(position: Int, convertView: View?, parent: android.view.ViewGroup): View {
                val item = getItem(position) ?: return convertView ?: View(this@MainActivity)
                val card: LinearLayout
                val icon: ImageView
                val details: LinearLayout
                val title: TextView
                val metrics: TextView
                val meta: TextView
                if (convertView == null) {
                    card = LinearLayout(this@MainActivity).apply {
                        orientation = LinearLayout.HORIZONTAL
                        gravity = Gravity.CENTER_VERTICAL
                        setPadding(dp(10), dp(8), dp(10), dp(8))
                        background = screenCard()
                        minimumHeight = dp(76)
                    }
                    icon = ImageView(this@MainActivity).apply {
                        scaleType = ImageView.ScaleType.FIT_CENTER
                        contentDescription = item.name
                    }
                    card.addView(icon, LinearLayout.LayoutParams(dp(30), dp(30)))
                    details = LinearLayout(this@MainActivity).apply { orientation = LinearLayout.VERTICAL }
                    title = screenLabel("", 14f, 0xFF294B32.toInt(), true)
                    metrics = screenLabel("", 11f, 0xFF71806B.toInt())
                    meta = screenLabel("", 9f, 0xFF8B927E.toInt())
                    meta.visibility = View.GONE
                    details.addView(title); details.addView(metrics)
                    card.addView(details, LinearLayout.LayoutParams(0, -2, 1f).apply { marginStart = dp(7) })
                    card.tag = arrayOf(icon, title, metrics, meta)
                } else {
                    card = convertView as LinearLayout
                    val views = card.tag as Array<*>
                    icon = views[0] as ImageView
                    title = views[1] as TextView
                    metrics = views[2] as TextView
                    meta = views[3] as TextView
                }
                val fallbackIcon: android.graphics.drawable.Drawable? = null
                OfficialSflAssets.loadImage(
                    this@MainActivity,
                    OfficialSflAssets.marketplaceImageUrl(this@MainActivity, item),
                    icon,
                    fallbackIcon,
                    72
                )
                val tracked = watchedKeys.contains(item.key)
                title.text = (if (tracked) "★ " else "") + item.name
                val priceLabel = if (item.collection.equals("resources", ignoreCase = true)) "Floor P2P/unidad" else "Última venta P2P"
                val priceText = marketPriceFor(item)?.let { priceLabel + ": " + fmt(it) + " FLOWER" } ?: priceLabel + " no disponible"
                metrics.text = if (tracked) "★ Seguimiento prioritario  ·  " + priceText else priceText
                meta.text = item.category.title + (if (item.isSeasonal) "  ·  Cave Dwellers" else "") + "  ·  " + item.key
                applyReadableTheme(card)
                return card
            }
        }
        marketEmptyView.text = if (currentMarket() == "p2p" && marketItems.isEmpty())
            "No hay objetos en esta categoría con ese filtro. Los NFT se cargan desde el catálogo local."
        else "No hay objetos en esta categoría con ese filtro."
        marketList.adapter = adapter
        marketRenderedUpdatedAt = prefs.getLong("updated", 0L)
        if (selectedSectionIndex == 6) refreshMaterialProfitSummary()
        if (selectedSectionIndex == 4) refreshCropGrowthSummary()
    }

    private fun buildFarmPage(): View {
        val scroll = ScrollView(this).apply { setBackgroundColor(0xFFF1E8D2.toInt()) }
        val body = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(18), dp(18), dp(28))
        }
        body.addView(screenLabel("TU GRANJA", 24f, 0xFF294B32.toInt(), true))
        body.addView(screenLabel("Introduce el Farm ID que aparece en tu perfil de Sunflower Land. No necesitas introducir tu API key aquí.", 12f, 0xFF71806B.toInt()))
        farmBumpkinImage = ImageView(this).apply {
            scaleType = ImageView.ScaleType.FIT_CENTER
            contentDescription = "Bumpkin de la granja conectada"
            visibility = View.GONE
            setBackgroundColor(0xFF292238.toInt())
        }
        body.addView(farmBumpkinImage, LinearLayout.LayoutParams(dp(120), dp(120)).apply {
            bottomMargin = dp(10)
        })
        farmIdInput = EditText(this).apply {
            hint = "Ej. 12345"
            inputType = android.text.InputType.TYPE_CLASS_NUMBER
            setSingleLine(true)
            textSize = 17f
            setTextColor(0xFF263B2D.toInt())
            setHintTextColor(0xFF8B927E.toInt())
            setPadding(dp(12), dp(10), dp(12), dp(10))
            background = screenCard()
            setText(prefs.getString("farm_id", "") ?: "")
        }
        body.addView(farmIdInput, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(10) })
        farmStatusLabel = screenLabel("Sin granja conectada.", 13f, 0xFF71806B.toInt())
        body.addView(farmStatusLabel)
        farmSummaryLabel = screenLabel("La conexión usa el Worker de Alarma SFL. La clave de Community API permanece protegida en Cloudflare.", 13f)
        body.addView(farmSummaryLabel)
        body.addView(Button(this).apply {
            text = "GUARDAR Y CONECTAR"
            isAllCaps = false
            setOnClickListener {
                val id = farmIdInput.text.toString().trim()
                if (!id.matches(Regex("[0-9]{1,24}"))) {
                    Toast.makeText(this@MainActivity, "Introduce un Farm ID numérico válido.", Toast.LENGTH_LONG).show()
                    return@setOnClickListener
                }
                connectFarm(id)
            }
        })
        body.addView(Button(this).apply {
            text = "DESCONECTAR GRANJA"
            isAllCaps = false
            setOnClickListener {
                prefs.edit().remove("farm_id").remove("farm_profile_json").remove("farm_profile_updated").apply()
                farmIdInput.setText("")
                if (::homeFarmIdInput.isInitialized) homeFarmIdInput.setText("")
                refreshFarmSummary()
                Toast.makeText(this@MainActivity, "Farm ID eliminado de este dispositivo.", Toast.LENGTH_SHORT).show()
            }
        })
        farmAssets = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(15), dp(12), dp(15), dp(14))
            background = screenCard()
            visibility = View.GONE
        }
        body.addView(farmAssets, LinearLayout.LayoutParams(-1, -2).apply {
            topMargin = dp(12)
        })
        scroll.addView(body)
        return scroll
    }

    private fun connectFarm(farmId: String) {
        if (::farmStatusLabel.isInitialized) farmStatusLabel.text = "Consultando tu granja..."
        if (::farmSummaryLabel.isInitialized) farmSummaryLabel.text = "Estamos recuperando tus objetos, inventario y perfil."
        if (::homeFarmSummary.isInitialized) homeFarmSummary.text = "Conectando con la granja #" + farmId + "..."

        Thread {
            try {
                val response = requestFarmProfile(farmId)
                val farm = farmState(response)
                if (farm.length() == 0) throw IllegalStateException("La API respondió, pero no incluyó los datos de la granja.")
                prefs.edit()
                    .putString("farm_id", farmId)
                    .putString("farm_profile_json", response.toString())
                    .putLong("farm_profile_updated", System.currentTimeMillis())
                    .apply()

                runOnUiThread {
                    val username = farm.optString("username").takeIf { it.isNotBlank() }
                    if (::farmStatusLabel.isInitialized) farmStatusLabel.text = "Conectada · " + (username ?: "Granja #$farmId")
                    if (::farmSummaryLabel.isInitialized) farmSummaryLabel.text = describeFarm(response, farmId)
                    if (::homeFarmSummary.isInitialized) {
                        homeFarmSummary.text = (username?.let { "¡Bienvenido, $it!" } ?: "¡Tu granja está conectada!") +
                            "\nFarm ID #" + farmId
                    }
                    showBumpkinAvatar(response, farmId)
                    if (::homeFarmAssets.isInitialized) renderFarmAssets(response, homeFarmAssets, farmId)
                    if (::farmAssets.isInitialized) renderFarmAssets(response, farmAssets, farmId)
                    if (selectedSectionIndex == 6) refreshMaterialProfitSummary()
                    if (selectedSectionIndex == 4) refreshCropGrowthSummary()
                    if (selectedSectionIndex == 5) renderAnimalProgressionTable()
                    if (selectedSectionIndex == 11 && ::farmWorkshop.isInitialized) farmWorkshop.refresh()
                    if (::homeFarmIdInput.isInitialized) homeFarmIdInput.setText(farmId)
                    if (::farmIdInput.isInitialized) farmIdInput.setText(farmId)
                    Toast.makeText(this, "Granja cargada correctamente.", Toast.LENGTH_SHORT).show()
                }
            } catch (error: Exception) {
                val message = friendlyFarmError(error)
                runOnUiThread {
                    if (::farmStatusLabel.isInitialized) farmStatusLabel.text = "No se pudo conectar la granja."
                    if (::farmSummaryLabel.isInitialized) farmSummaryLabel.text = message
                    if (::homeFarmSummary.isInitialized) homeFarmSummary.text = message
                }
            }
        }.start()
    }

    private fun requestFarmProfile(farmId: String): org.json.JSONObject {
        var lastError: Exception? = null
        for (attempt in 0..2) {
            var connection: java.net.HttpURLConnection? = null
            try {
                val endpoint = "https://alarmasfl.finalshadovv.workers.dev/v1/farm/" + farmId
                connection = (java.net.URL(endpoint).openConnection() as java.net.HttpURLConnection).apply {
                    connectTimeout = 20000
                    readTimeout = 45000
                    requestMethod = "GET"
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("Connection", "close")
                    setRequestProperty("Cache-Control", "no-cache")
                    setRequestProperty("User-Agent", "AlarmaSFL-Android/1.5.5")
                }
                val code = connection.responseCode
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val responseText = stream?.bufferedReader()?.use { it.readText() } ?: ""
                if (code !in 200..299) {
                    val errorText = try {
                        org.json.JSONObject(responseText).optString("error")
                    } catch (_: Exception) { "" }
                    throw IllegalStateException(errorText.ifBlank { "La API respondió HTTP " + code })
                }
                return org.json.JSONObject(responseText)
            } catch (error: java.io.IOException) {
                lastError = error
                if (attempt == 2) throw error
                Thread.sleep(1000L * (attempt + 1))
            } finally {
                connection?.disconnect()
            }
        }
        throw lastError ?: IllegalStateException("No se pudo recuperar la granja.")
    }

    private fun friendlyFarmError(error: Exception): String {
        val message = error.message ?: "Error desconocido"
        val lower = message.lowercase(java.util.Locale.ROOT)
        return when {
            lower.contains("connection reset") || lower.contains("connection refused") ||
                lower.contains("failed to connect") ->
                "La conexión se interrumpió antes de recibir los datos. Tu Farm ID no se ha borrado; prueba otra vez cuando la conexión esté estable."
            lower.contains("timeout") ->
                "El servidor tardó demasiado en responder. Tu Farm ID no se ha borrado; vuelve a intentarlo."
            lower.contains("429") || lower.contains("too many") ->
                "Sunflower Land está limitando las consultas por el momento. Espera un poco y vuelve a intentarlo."
            lower.contains("404") || lower.contains("not found") ->
                "No se encontró esa granja. Comprueba que el Farm ID esté escrito correctamente."
            else -> message
        }
    }

    private fun showBumpkinAvatar(response: org.json.JSONObject, farmId: String) {
        val imageUrl = OfficialSflAssets.bumpkinImageUrl(this, response)
        if (::homeBumpkinImage.isInitialized) {
            homeBumpkinImage.visibility = if (imageUrl == null) View.GONE else View.VISIBLE
            OfficialSflAssets.loadImage(this, imageUrl, homeBumpkinImage, null, 128)
        }
        if (::farmBumpkinImage.isInitialized) {
            farmBumpkinImage.visibility = if (imageUrl == null) View.GONE else View.VISIBLE
            OfficialSflAssets.loadImage(this, imageUrl, farmBumpkinImage, null, 160)
        }
    }

private val bumpkinLevelXp = longArrayOf(0, 2, 22, 205, 555, 1155, 2155, 3405, 5405, 7905, 10905, 14405, 18405, 22905, 27905, 33655, 40155, 47405, 55405, 64155, 73905, 84655, 96405, 109155, 122905, 137405, 152905, 169405, 186905, 205405, 225405, 246905, 269905, 294405, 320405, 348405, 378405, 410405, 444405, 480405, 518905, 559905, 603405, 649405, 697905, 749405, 803905, 861405, 921905, 985405, 1053905, 1127405, 1205905, 1289405, 1377905, 1476405, 1584905, 1703405, 1831905, 1970405, 2128905, 2287405, 2485905, 2704405, 2942905, 3221405, 3539905, 3898405, 4296905, 4735405, 5233905, 5743905, 6263905, 6793905, 7333905, 7883905, 8443905, 9013905, 9593905, 10183905, 10783905, 11393905, 12013905, 12643905, 13283905, 13933905, 14593905, 15263905, 15943905, 16633905, 17333905, 18043905, 18763905, 19493905, 20233905, 20983905, 21743905, 22513905, 23293905, 24083905, 24893905, 25723905, 26573905, 27443905, 28333905, 29243905, 30173905, 31123905, 32093905, 33083905, 34093905, 35123905, 36173905, 37243905, 38333905, 39443905, 40573905, 41723905, 42893905, 44083905, 45293905, 46523905, 47773905, 49043905, 50333905, 51653905, 53003905, 54383905, 55793905, 57233905, 58708905, 60218905, 61763905, 63343905, 64958905, 66613905, 68308905, 70043905, 71818905, 73633905, 75493905, 77398905, 79348905, 81343905, 83383905, 85473905, 87613905, 89803905, 92043905, 94333905)

    private fun bumpkinProgress(experience: Double): Triple<Int, Double, Double> {
        var level = 1
        for (index in bumpkinLevelXp.indices) {
            if (experience >= bumpkinLevelXp[index].toDouble()) level = index + 1 else break
        }
        if (level >= bumpkinLevelXp.size) return Triple(150, 0.0, 0.0)
        val current = bumpkinLevelXp[level - 1].toDouble()
        val next = bumpkinLevelXp[level].toDouble()
        return Triple(level, (experience - current).coerceAtLeast(0.0), next - current)
    }

    private fun farmDate(timestamp: Long): String {
        if (timestamp <= 0L) return "—"
        return try {
            java.text.SimpleDateFormat("d MMM yyyy", java.util.Locale("es")).format(java.util.Date(timestamp))
        } catch (_: Exception) { "—" }
    }

    private fun farmRemaining(timestamp: Long): String {
        val remaining = timestamp - System.currentTimeMillis()
        if (remaining <= 0L) return "Listo"
        val totalHours = remaining / 3_600_000L
        val days = totalHours / 24L
        val hours = totalHours % 24L
        return if (days > 0) "${days}d ${hours}h" else "${hours}h"
    }

    private fun inventoryAmount(farm: org.json.JSONObject, name: String): Double? =
        farmNumber(farm.optJSONObject("inventory")?.opt(name))

    private fun describeFarm(response: org.json.JSONObject, farmId: String): String {
        val data = response.optJSONObject("data") ?: response
        val farm = data.optJSONObject("farm") ?: data
        val island = farm.optJSONObject("island")
        val faction = farm.optJSONObject("faction")
        val bumpkin = farm.optJSONObject("bumpkin")
        val experience = farmNumber(bumpkin?.opt("experience"))
        val level = experience?.let { bumpkinProgress(it) }
        val vipExpiry = farmNumber(farm.optJSONObject("vip")?.opt("expiresAt"))?.toLong()
        val vipDays = vipExpiry?.let { kotlin.math.ceil((it - System.currentTimeMillis()) / 86_400_000.0).toLong() }
        val username = farm.optString("username").takeIf { it.isNotBlank() } ?: "Granjero"
        val islandName = island?.optString("type")?.takeIf { it.isNotBlank() }
        return buildString {
            append(username).append(" · Farm ID #").append(data.optString("id", farmId))
            islandName?.let { append("\n").append(it.replaceFirstChar { c -> c.uppercase() }) }
            faction?.optString("name")?.takeIf { it.isNotBlank() }?.let { append("\nFacción: ").append(it) }
            level?.let { append("\nNivel ").append(it.first).append(" · ")
            .append(formatFarmNumber(it.second)).append(" / ").append(formatFarmNumber(it.third)).append(" XP") }
            farmNumber(farm.opt("coins"))?.let { append("\nCoins: ").append(formatFarmNumber(it)) }
            farmNumber(farm.opt("balance"))?.let { append(" · FLOWER: ").append(formatFarmNumber(it)) }
            vipDays?.takeIf { it > 0 }?.let { append("\nVIP: quedan ").append(it).append(" días") }
        }
    }

    private fun refreshFarmSummary() {
        if (!::farmStatusLabel.isInitialized) return
        val farmId = prefs.getString("farm_id", "") ?: ""
        val raw = prefs.getString("farm_profile_json", null)
        if (farmId.isBlank()) {
            farmStatusLabel.text = "Sin granja conectada."
            farmSummaryLabel.text = "Introduce tu Farm ID para consultar el perfil público de tu granja."
            if (::homeFarmSummary.isInitialized) homeFarmSummary.text = "Conecta tu Farm ID para personalizar la aplicación."
            if (::homeBumpkinImage.isInitialized) {
                homeBumpkinImage.setImageDrawable(null)
                homeBumpkinImage.visibility = View.GONE
            }
            if (::farmBumpkinImage.isInitialized) {
                farmBumpkinImage.setImageDrawable(null)
                farmBumpkinImage.visibility = View.GONE
            }
            if (::homeFarmAssets.isInitialized) {
                homeFarmAssets.removeAllViews()
                homeFarmAssets.visibility = View.GONE
            }
            if (::farmAssets.isInitialized) {
                farmAssets.removeAllViews()
                farmAssets.visibility = View.GONE
            }
        } else if (!raw.isNullOrBlank()) {
            val response = try { org.json.JSONObject(raw) } catch (_: Exception) { org.json.JSONObject() }
            val farm = farmState(response)
            val username = farm.optString("username").takeIf { it.isNotBlank() }
            farmStatusLabel.text = "Granja guardada · " + (username ?: "#$farmId")
            farmSummaryLabel.text = describeFarm(response, farmId)
            showBumpkinAvatar(response, farmId)
            if (::homeFarmSummary.isInitialized) {
                homeFarmSummary.text = (username?.let { "¡Bienvenido, $it!" } ?: "¡Tu granja está conectada!") +
                    "\nFarm ID #" + farmId
            }
            if (::homeFarmAssets.isInitialized) renderFarmAssets(response, homeFarmAssets, farmId)
            if (::farmAssets.isInitialized) renderFarmAssets(response, farmAssets, farmId)
        } else {
            farmStatusLabel.text = "Farm ID guardado · #$farmId"
            farmSummaryLabel.text = "Aún no se ha recuperado el perfil. Pulsa GUARDAR Y CONECTAR."
            if (::homeFarmSummary.isInitialized) homeFarmSummary.text = "Farm ID configurado · #$farmId"
        }
        if (::farmIdInput.isInitialized && farmIdInput.text.isNullOrBlank() && farmId.isNotBlank()) {
            farmIdInput.setText(farmId)
        }
        if (::homeFarmIdInput.isInitialized && homeFarmIdInput.text.isNullOrBlank() && farmId.isNotBlank()) {
            homeFarmIdInput.setText(farmId)
        }
    }

    private fun farmState(response: org.json.JSONObject): org.json.JSONObject {
        val data = response.optJSONObject("data") ?: response
        return data.optJSONObject("farm") ?: data
    }

    private fun farmNumber(value: Any?): Double? {
        return when (value) {
            is Number -> value.toDouble().takeIf { it.isFinite() }
            is String -> value.trim().replace(',', '.').toDoubleOrNull()?.takeIf { it.isFinite() }
            is org.json.JSONObject -> {
                val keys = listOf("value", "amount", "quantity", "count", "balance", "level")
                keys.firstNotNullOfOrNull { key ->
                    if (value.has(key)) farmNumber(value.opt(key)) else null
                }
            }
            else -> null
        }
    }

    private fun formatFarmNumber(value: Double): String {
        return if (kotlin.math.abs(value - kotlin.math.round(value)) < 0.000001) {
            value.toLong().toString()
        } else {
            "%.3f".format(java.util.Locale.US, value).trimEnd('0').trimEnd('.')
        }
    }

    private fun farmMapLines(map: org.json.JSONObject?): String {
        if (map == null || map.length() == 0) return ""
        val lines = mutableListOf<String>()
        val keys = map.keys().asSequence().toList().sortedBy { it.lowercase(java.util.Locale.ROOT) }
        for (key in keys) {
            val value = map.opt(key)
            val amount = farmNumber(value)
            val line = when {
                amount != null -> "$key  ×  " + formatFarmNumber(amount)
                value is org.json.JSONArray -> "$key  ×  " + value.length()
                value is org.json.JSONObject -> {
                    val detail = listOf("name", "type", "item", "crop", "level")
                        .firstNotNullOfOrNull { field ->
                            value.opt(field)?.toString()?.takeIf { it.isNotBlank() && it != "null" }
                        }
                    if (detail != null && detail != key) "$key  ·  $detail" else "$key  ·  1 registrado"
                }
                value == null || value == org.json.JSONObject.NULL -> null
                else -> "$key  ·  $value"
            }
            if (!line.isNullOrBlank()) lines += line
        }
        return lines.joinToString("\n")
    }

    private fun farmObjectCount(value: Any?): Int {
        return when (value) {
            is org.json.JSONObject -> value.length()
            is org.json.JSONArray -> value.length()
            else -> 0
        }
    }

    private fun addFarmSection(container: LinearLayout, title: String, details: String) {
        val lines = details.lines().map { it.trim() }.filter { it.isNotBlank() }
        if (lines.isEmpty()) return

        val section = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(0xFFFFFCF5.toInt())
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), 0xFF8A6B4B.toInt())
            }
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val titleView = screenLabel(title, 12f, 0xFF355B3E.toInt(), true)
        header.addView(titleView, LinearLayout.LayoutParams(0, -2, 1f))
        val canCollapse = lines.size > 5
        val toggle = screenLabel(if (canCollapse) "Ver  ▾" else "", 10f, 0xFF8A775D.toInt(), true)
        header.addView(toggle)
        section.addView(header)

        val content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val compactInventory = lines.size > 12
        if (compactInventory) {
            // Long inventory lists stay as one lightweight text view until opened.
            content.addView(TextView(this).apply {
                text = details
                textSize = 11f
                setTextColor(0xFF586454.toInt())
                setLineSpacing(dp(1).toFloat(), 1f)
                setTextIsSelectable(true)
            })
        } else {
            lines.forEachIndexed { index, line ->
                val separator = line.indexOf(':')
                if (separator > 0) {
                    val row = LinearLayout(this).apply {
                        orientation = LinearLayout.HORIZONTAL
                        gravity = Gravity.CENTER_VERTICAL
                        setPadding(0, dp(3), 0, dp(3))
                    }
                    row.addView(TextView(this).apply {
                        text = line.substring(0, separator).trim()
                        textSize = 10.5f
                        setTextColor(0xFF858477.toInt())
                        maxLines = 3
                    }, LinearLayout.LayoutParams(0, -2, 0.45f))
                    row.addView(TextView(this).apply {
                        text = line.substring(separator + 1).trim()
                        textSize = 11.5f
                        setTextColor(0xFF334638.toInt())
                        gravity = Gravity.END or Gravity.CENTER_VERTICAL
                        setTypeface(typeface, android.graphics.Typeface.BOLD)
                        maxLines = 3
                    }, LinearLayout.LayoutParams(0, -2, 0.55f))
                    content.addView(row)
                } else {
                    content.addView(TextView(this).apply {
                        text = line
                        textSize = 11.5f
                        setTextColor(0xFF586454.toInt())
                        setPadding(0, dp(3), 0, dp(3))
                        maxLines = 3
                    })
                }
                if (index < lines.lastIndex) {
                    content.addView(View(this).apply {
                        setBackgroundColor(0xFFEFE7D8.toInt())
                    }, LinearLayout.LayoutParams(-1, dp(1)).apply {
                        topMargin = dp(2)
                    })
                }
            }
        }

        val expandedByDefault = title in setOf("PERFIL", "SALDOS", "FACCIÓN") || lines.size <= 5
        content.visibility = if (canCollapse && !expandedByDefault) View.GONE else View.VISIBLE
        toggle.text = when {
            !canCollapse -> ""
            expandedByDefault -> "Ocultar  ▴"
            else -> "Ver  ▾"
        }
        header.isClickable = canCollapse
        header.setOnClickListener {
            if (!canCollapse) return@setOnClickListener
            val expand = content.visibility != View.VISIBLE
            content.visibility = if (expand) View.VISIBLE else View.GONE
            toggle.text = if (expand) "Ocultar  ▴" else "Ver  ▾"
        }
        section.addView(content)
        applyReadableTheme(section)
        container.addView(section, LinearLayout.LayoutParams(-1, -2).apply {
            topMargin = dp(9)
        })
    }

    private fun factionRequestLines(faction: org.json.JSONObject): String {
        val lines = mutableListOf<String>()
        val kitchen = faction.optJSONObject("kitchen")?.optJSONArray("requests") ?: org.json.JSONArray()
        for (i in 0 until minOf(kitchen.length(), 4)) {
            val request = kitchen.optJSONObject(i) ?: continue
            val item = request.optString("item")
            val amount = farmNumber(request.opt("amount"))
            if (item.isNotBlank()) lines += "Cocina · ${item}" + (amount?.let { " × ${formatFarmNumber(it)}" } ?: "")
        }
        val pet = faction.optJSONObject("pet")?.optJSONArray("requests") ?: org.json.JSONArray()
        for (i in 0 until minOf(pet.length(), 4)) {
            val request = pet.optJSONObject(i) ?: continue
            val food = request.optString("food")
            val quantity = farmNumber(request.opt("quantity"))
            if (food.isNotBlank()) lines += "Mascota · ${food}" + (quantity?.let { " × ${formatFarmNumber(it)}" } ?: "")
        }
        return lines.joinToString("\n")
    }

    private fun currentDateKey(): String =
        java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())

    private fun renderFarmAssets(response: org.json.JSONObject, container: LinearLayout, farmId: String) {
        val data = response.optJSONObject("data") ?: response
        val farm = farmState(response)
        container.removeAllViews()
        container.visibility = View.VISIBLE
        container.addView(screenLabel("RESUMEN DE TU GRANJA", 18f, 0xFF294B32.toInt(), true))
        val identity = mutableListOf<String>()
        val username = farm.optString("username").takeIf { it.isNotBlank() }
        if (username != null) identity += "Jugador: $username"
        identity += "Farm ID: #${data.optString("id", farmId)}"
        data.opt("nft_id")?.toString()?.takeIf { it.isNotBlank() && it != "null" }?.let { identity += "NFT vinculado: #$it" }
        val island = farm.optJSONObject("island")
        island?.optString("type")?.takeIf { it.isNotBlank() }?.let { identity += "Isla: " + it.replaceFirstChar { c -> c.uppercase() } }
        val faction = farm.optJSONObject("faction")
        faction?.optString("name")?.takeIf { it.isNotBlank() }?.let { identity += "Facción: " + it.replaceFirstChar { c -> c.uppercase() } }
        val expansions = inventoryAmount(farm, "Basic Land")
        expansions?.let { identity += "Expansiones: " + formatFarmNumber(it) }
        farmNumber(farm.opt("createdAt"))?.toLong()?.let { identity += "Granjero desde: " + farmDate(it) }
        for (social in listOf("telegram" to "Telegram", "discord" to "Discord")) {
            val value = farm.opt(social.first)
            val connected = value != null && value != org.json.JSONObject.NULL &&
                (value !is String || value.isNotBlank())
            identity += "${social.second}: " + if (connected) "Conectado" else "No conectado"
        }
        val vipExpiry = farmNumber(farm.optJSONObject("vip")?.opt("expiresAt"))?.toLong()
        if (vipExpiry != null && vipExpiry > System.currentTimeMillis()) {
            val days = kotlin.math.ceil((vipExpiry - System.currentTimeMillis()) / 86_400_000.0).toLong()
            identity += "VIP: quedan $days días"
        } else identity += "VIP: no activo"
        identity += "Verificada: " + if (farm.optBoolean("verified")) "Sí" else "No"

        val bumpkin = farm.optJSONObject("bumpkin")
        val xp = farmNumber(bumpkin?.opt("experience"))
        if (xp != null) {
            val progress = bumpkinProgress(xp)
            identity += "Nivel Bumpkin: ${progress.first} · ${formatFarmNumber(progress.second)} / ${formatFarmNumber(progress.third)} XP"
        }
        val dailyRewards = farm.optJSONObject("dailyRewards")
        farmNumber(dailyRewards?.opt("streaks"))?.let { identity += "Racha diaria: ${formatFarmNumber(it)} días" }
        addFarmSection(container, "PERFIL", identity.joinToString("\n"))

        // Skills and equipment are read from the official farm state when present.
        // Missing fields stay explicitly marked; they are never replaced with guesses.
        val skills = bumpkin?.optJSONObject("skills")
        addFarmSection(
            container,
            "SKILLS DEL BUMPKIN",
            if (skills != null && skills.length() > 0) farmMapLines(skills)
            else "Dato no incluido en la respuesta recibida."
        )

        val equipped = bumpkin?.optJSONObject("equipped")
        addFarmSection(
            container,
            "EQUIPO ACTIVO",
            if (equipped != null && equipped.length() > 0) farmMapLines(equipped)
            else "Dato no incluido en la respuesta recibida."
        )

        val season = farm.optJSONObject("season")
        addFarmSection(
            container,
            "ESTACIÓN ACTUAL",
            season?.optString("season")?.takeIf { it.isNotBlank() }
                ?.replaceFirstChar { c -> c.uppercase() }
                ?: "Dato no incluido en la respuesta recibida."
        )

        val money = mutableListOf<String>()
        farmNumber(farm.opt("coins"))?.let { money += "Coins: " + formatFarmNumber(it) }
        farmNumber(farm.opt("balance"))?.let { money += "FLOWER: " + formatFarmNumber(it) }
        inventoryAmount(farm, "Gem")?.let { money += "Gemas: " + formatFarmNumber(it) }
        inventoryAmount(farm, "Mark")?.let { money += "Marks: " + formatFarmNumber(it) }
        inventoryAmount(farm, "Love Charm")?.let { money += "Love Charms: " + formatFarmNumber(it) }
        inventoryAmount(farm, "Cheer")?.let { money += "Cheers: " + formatFarmNumber(it) }
        addFarmSection(container, "SALDOS", money.joinToString("\n"))

        val games = farm.optJSONObject("minigames")?.optJSONObject("games")
        if (games != null) {
            val today = currentDateKey()
            var completed = 0
            val keys = games.keys()
            while (keys.hasNext()) {
                val game = games.optJSONObject(keys.next()) ?: continue
                val history = game.optJSONObject("history") ?: continue
                val todayResult = history.optJSONObject(today) ?: continue
                if (farmNumber(todayResult.opt("prizeClaimedAt")) != null) completed++
            }
            addFarmSection(container, "MINIJUEGOS DE HOY", "$completed recompensas reclamadas hoy · ${games.length()} registros en el perfil")
        }

        val chores = farm.optJSONObject("kingdomChores")
        val choresArray = chores?.optJSONArray("chores")
        if (chores != null && choresArray != null) {
            val done = chores.optInt("choresCompleted", 0)
            addFarmSection(container, "TAREAS SEMANALES", "$done / ${choresArray.length()} completadas · ${chores.optInt("choresSkipped", 0)} omitidas")
        }
        val choreBoard = farm.optJSONObject("choreBoard")?.optJSONObject("chores")
        if (choreBoard != null && choreBoard.length() > 0) {
            addFarmSection(container, "TAREAS DE NPC", "${choreBoard.length()} tareas registradas")
        }

        if (faction != null) {
            val factionLines = mutableListOf<String>()
            faction.optString("name").takeIf { it.isNotBlank() }?.let { factionLines += "Facción: " + it }
            farmNumber(faction.opt("points"))?.let { factionLines += "Puntos acumulados: " + formatFarmNumber(it) }
            faction.optJSONObject("pet")?.optString("week")?.takeIf { it.isNotBlank() }?.let { factionLines += "Semana de mascota: $it" }
            faction.optJSONObject("kitchen")?.optString("week")?.takeIf { it.isNotBlank() }?.let { factionLines += "Semana de cocina: $it" }
            factionRequestLines(faction).takeIf { it.isNotBlank() }?.let { factionLines += it }
            val history = faction.optJSONObject("history")
            if (history != null && history.length() > 0) {
                val keys = history.keys().asSequence().toList().sorted()
                val week = history.optJSONObject(keys.last())
                val collective = week?.optJSONObject("collectivePet")
                if (collective != null) {
                    factionLines += "Mascota del grupo: ${formatFarmNumber(farmNumber(collective.opt("totalXP")) ?: 0.0)} / ${formatFarmNumber(farmNumber(collective.opt("goalXP")) ?: 0.0)} XP · racha ${collective.optInt("streak", 0)}"
                }
            }
            addFarmSection(container, "FACCIÓN", factionLines.joinToString("\n"))
        }

        val construction = farm.optJSONObject("expansionConstruction")
        if (construction != null) {
            val readyAt = farmNumber(construction.opt("readyAt"))?.toLong()
            val constructionText = readyAt?.let { "Construcción: " + farmRemaining(it) } ?: "Construcción en curso"
            addFarmSection(container, "PRÓXIMA EXPANSIÓN", constructionText)
        }

        val activity = farm.optJSONObject("farmActivity")
        if (activity != null) {
            val labels = listOf(
                "Sunflower Harvested" to "Girasoles cosechados",
                "Egg Collected" to "Huevos recogidos",
                "Tree Chopped" to "Árboles talados",
                "Stone Mined" to "Piedra minada",
                "Iron Mined" to "Hierro minado",
                "Gold Mined" to "Oro minado",
                "Crimstone Mined" to "Crimstone minado"
            )
            val activityLines = labels.mapNotNull { (key, label) ->
                farmNumber(activity.opt(key))?.let { "$label: " + formatFarmNumber(it) }
            }.toMutableList()
            farmNumber(farm.optJSONObject("delivery")?.opt("fulfilledCount"))?.let { activityLines += "Entregas: " + formatFarmNumber(it) }
            if (activityLines.isNotEmpty()) addFarmSection(container, "ACTIVIDAD", activityLines.joinToString("\n"))
        }

        val inventory = farm.optJSONObject("inventory")
        addFarmSection(container, "INVENTARIO Y RECURSOS", farmMapLines(inventory))
        addFarmSection(container, "VESTUARIO", farmMapLines(farm.optJSONObject("wardrobe")))
        addFarmSection(container, "ALMACÉN", farmMapLines(farm.optJSONObject("stock")))
        val home = farm.optJSONObject("home")
        addFarmSection(container, "COLECCIONABLES COLOCADOS", farmMapLines(home?.optJSONObject("collectibles")))
        val interiorCollectibles = farm.optJSONObject("interior")?.optJSONObject("ground")?.optJSONObject("collectibles")
        addFarmSection(container, "COLECCIONABLES DEL INTERIOR", farmMapLines(interiorCollectibles))
        addFarmSection(container, "COLECCIONABLES", farmMapLines(farm.optJSONObject("collectibles")))
        val pets = farm.optJSONObject("pets")
        val petLines = mutableListOf<String>()
        if (pets == null) {
            petLines += "Datos de mascotas no incluidos en la respuesta."
        } else {
            val commonPets = pets.optJSONObject("common")
            val nftPets = pets.optJSONObject("nfts")
            petLines += if (commonPets == null) "Mascotas comunes: dato no incluido."
                else if (commonPets.length() == 0) "Mascotas comunes: ninguna registrada."
                else "Mascotas comunes:\n" + farmMapLines(commonPets)
            petLines += if (nftPets == null) "Mascotas NFT: dato no incluido."
                else if (nftPets.length() == 0) "Mascotas NFT: ninguna registrada."
                else "Mascotas NFT:\n" + farmMapLines(nftPets)
        }
        addFarmSection(container, "MASCOTAS", petLines.joinToString("\n"))
        val buds = farm.optJSONObject("buds")
        addFarmSection(
            container,
            "BUDS",
            if (buds == null) "Dato no incluido en la respuesta."
            else if (buds.length() == 0) "No hay Buds registrados."
            else farmMapLines(buds)
        )

        val farmHands = farm.optJSONObject("farmHands")
        addFarmSection(container, "TRABAJADORES", farmMapLines(farmHands?.optJSONObject("bumpkins")))

        val terrainMaps = listOf(
            "Parcelas de cultivo" to farm.optJSONObject("crops"),
            "Árboles" to farm.optJSONObject("trees"),
            "Piedras" to farm.optJSONObject("stones"),
            "Oro" to farm.optJSONObject("gold"),
            "Hierro" to farm.optJSONObject("iron"),
            "Crimstone" to farm.optJSONObject("crimstones"),
            "Sunstones" to farm.optJSONObject("sunstones"),
            "Cristales de ascensión" to farm.optJSONObject("ascensionCrystals"),
            "Frutales" to farm.optJSONObject("fruitPatches"),
            "Invernadero" to farm.optJSONObject("greenhouse")?.optJSONObject("pots"),
            "Colmenas" to farm.optJSONObject("beehives")?.optJSONObject("hives"),
            "Flores" to farm.optJSONObject("flowers")?.optJSONObject("flowerBeds"),
            "Reservas de petróleo" to farm.optJSONObject("oilReserves")
        )
        val terrainSummary = terrainMaps.mapNotNull { (label, map) ->
            val count = farmObjectCount(map)
            if (count > 0) "$label: $count" else null
        }
        if (terrainSummary.isNotEmpty()) {
            addFarmSection(container, "TERRENO Y PRODUCCIÓN", terrainSummary.joinToString("\n"))
        }

        fun summarisePlacements(map: org.json.JSONObject?, nestedKey: String): String {
            if (map == null || map.length() == 0) return "Sin registros en la respuesta."
            val grouped = linkedMapOf<String, MutableList<org.json.JSONObject>>()
            val keys = map.keys()
            while (keys.hasNext()) {
                val entry = map.optJSONObject(keys.next()) ?: continue
                val nested = entry.optJSONObject(nestedKey) ?: continue
                val name = nested.optString("name").takeIf { it.isNotBlank() } ?: continue
                grouped.getOrPut(name) { mutableListOf() }.add(nested)
            }
            if (grouped.isEmpty()) return "No hay elementos plantados registrados."
            return grouped.toSortedMap().entries.joinToString("\n") { (name, entries) ->
                val durations = entries.mapNotNull { farmNumber(it.opt("baseDurationMs")) }.distinct()
                val durationText = if (durations.size == 1) {
                    " · duración registrada: " + formatDurationMs(durations.first())
                } else if (durations.size > 1) {
                    " · duraciones registradas: " + durations.joinToString(", ") { formatDurationMs(it) }
                } else ""
                val harvests = entries.mapNotNull { farmNumber(it.opt("harvestsLeft")) }.sum()
                val harvestText = if (entries.any { it.has("harvestsLeft") }) {
                    " · cosechas restantes: " + formatFarmNumber(harvests)
                } else ""
                "$name × ${entries.size}$durationText$harvestText"
            }
        }

        addFarmSection(container, "CULTIVOS PLANTADOS", summarisePlacements(farm.optJSONObject("crops"), "crop"))
        addFarmSection(container, "FRUTALES PLANTADOS", summarisePlacements(farm.optJSONObject("fruitPatches"), "fruit"))

        val greenhouse = farm.optJSONObject("greenhouse")
        val greenhouseLines = mutableListOf<String>()
        farmNumber(greenhouse?.opt("oil"))?.let { greenhouseLines += "Aceite: " + formatFarmNumber(it) }
        val greenhousePots = greenhouse?.optJSONObject("pots")
        greenhouseLines += "Macetas: " + (greenhousePots?.length() ?: 0)
        if (greenhousePots != null && greenhousePots.length() > 0) {
            greenhouseLines += farmMapLines(greenhousePots)
        }
        addFarmSection(container, "INVERNADERO", greenhouseLines.joinToString("\n"))

        val flowerBeds = farm.optJSONObject("flowers")?.optJSONObject("flowerBeds")
        addFarmSection(container, "FLORES PLANTADAS", summarisePlacements(flowerBeds, "flower"))

        val hives = farm.optJSONObject("beehives")
        val hiveLines = mutableListOf<String>()
        if (hives == null || hives.length() == 0) {
            hiveLines += "Sin colmenas registradas."
        } else {
            val hiveKeys = hives.keys()
            while (hiveKeys.hasNext()) {
                val hiveId = hiveKeys.next()
                val hive = hives.optJSONObject(hiveId) ?: continue
                val produced = farmNumber(hive.optJSONObject("honey")?.opt("produced"))
                hiveLines += "Colmena #$hiveId · miel registrada: " +
                    (produced?.let { formatFarmNumber(it) } ?: "dato faltante") +
                    " · flores conectadas: " + (hive.optJSONArray("flowers")?.length() ?: 0)
            }
        }
        addFarmSection(container, "COLMENAS Y MIEL", hiveLines.joinToString("\n"))

        val nodeLines = mutableListOf<String>()
        listOf(
            "Árboles" to "trees",
            "Piedra" to "stones",
            "Hierro" to "iron",
            "Oro" to "gold",
            "Crimstone" to "crimstones",
            "Sunstones" to "sunstones",
            "Petróleo" to "oilReserves"
        ).forEach { (label, key) ->
            val nodes = farm.optJSONObject(key)
            if (nodes == null) {
                nodeLines += "$label: dato no incluido."
            } else {
                var active = 0
                val nodeKeys = nodes.keys()
                while (nodeKeys.hasNext()) {
                    val node = nodes.optJSONObject(nodeKeys.next()) ?: continue
                    val removed = node.opt("removedAt")
                    if (removed == null || removed == org.json.JSONObject.NULL) active++
                }
                nodeLines += "$label: $active activos / ${nodes.length()} registros"
            }
        }
        addFarmSection(container, "NODOS DE RECURSOS", nodeLines.joinToString("\n"))

        val buildings = farm.optJSONObject("buildings")
        val buildingLines = mutableListOf<String>()
        if (buildings != null && buildings.length() > 0) buildingLines += farmMapLines(buildings)
        listOf("henHouse", "barn", "pigpen", "waterWell", "agingShed", "petHouse", "craftingBox")
            .forEach { key ->
                val value = farm.opt(key)
                if (value is org.json.JSONObject && value.length() > 0 && buildingLines.none { it.startsWith(key) }) {
                    buildingLines += key + "  ·  disponible"
                }
            }
        addFarmSection(container, "EDIFICIOS Y ESTACIONES", buildingLines.joinToString("\n"))

        // Show the actual animal records found in each building. Do not infer
        // feed type, sleep duration or production from the building alone.
        val animalLines = mutableListOf<String>()
        listOf(
            "Gallinero" to "henHouse",
            "Granero" to "barn",
            "Porqueriza" to "pigpen"
        ).forEach { (buildingLabel, buildingKey) ->
            val building = farm.optJSONObject(buildingKey)
            if (building == null) {
                animalLines += "$buildingLabel: dato no incluido en la respuesta."
            } else {
                val level = farmNumber(building.opt("level"))
                val animals = building.optJSONObject("animals")
                val animalCount = animals?.length() ?: 0
                val heading = buildString {
                    append(buildingLabel)
                    level?.let { append(" · Nivel ").append(formatFarmNumber(it)) }
                    append(" · ").append(animalCount).append(" registrados")
                }
                animalLines += heading
                if (animals == null || animals.length() == 0) {
                    animalLines += "  Detalle individual no incluido en la respuesta."
                } else {
                    animals.keys().asSequence().toList().sorted().forEach { animalId ->
                        val animal = animals.optJSONObject(animalId) ?: return@forEach
                        val details = mutableListOf<String>()
                        animal.optString("type").takeIf { it.isNotBlank() }?.let { details += it }
                        animal.optString("state").takeIf { it.isNotBlank() }?.let { details += "Estado: $it" }
                        farmNumber(animal.opt("experience"))?.let {
                            details += "XP: " + formatFarmNumber(it)
                        }
                        farmNumber(animal.opt("baseDurationMs"))?.takeIf { it > 0.0 }?.let {
                            details += "Ciclo con bonificaciones: " + formatDurationMs(it) + " (base del juego: 24 h)"
                        }
                        animal.optJSONObject("feedBuff")?.optString("name")
                            ?.takeIf { it.isNotBlank() }?.let { details += "Alimento especial: $it" }
                        farmNumber(animal.optJSONObject("mud")?.opt("harvestsRemaining"))?.let {
                            details += "Cargas de barro: " + formatFarmNumber(it)
                        }
                        animalLines += "  #$animalId · " + details.joinToString(" · ").ifBlank {
                            "Datos individuales incompletos"
                        }
                    }
                }
            }
        }
        addFarmSection(
            container,
            "ANIMALES Y DATOS INDIVIDUALES",
            animalLines.joinToString("\n").ifBlank { "Datos de animales no incluidos en la respuesta." }
        )

        val updatedAt = farmNumber(data.opt("updatedAt"))?.toLong()
        updatedAt?.let { addFarmSection(container, "ÚLTIMA ACTUALIZACIÓN DE LA GRANJA", farmDate(it)) }
        if (container.childCount == 1) {
            container.addView(screenLabel("La API devolvió el perfil, pero no encontramos secciones que mostrar.", 12f, 0xFF71806B.toInt()))
        }
    }

    private fun styledSpinnerAdapter(items: List<String>, showIcons: Boolean = true): ArrayAdapter<String> {
        return object : ArrayAdapter<String>(this, android.R.layout.simple_spinner_item, items) {
            private fun styledView(position: Int, parent: android.view.ViewGroup?, dropdown: Boolean): TextView {
                return (getItem(position) ?: "").let { value ->
                    TextView(this@MainActivity).apply {
                        text = value
                        textSize = 15f
                        setTextColor(0xFF263B2D.toInt())
                        gravity = Gravity.CENTER_VERTICAL
                        setPadding(14, if (dropdown) 13 else 9, 14, if (dropdown) 13 else 9)
                        if (dropdown) {
                            setBackgroundColor(0xFFFFFCF4.toInt())
                            minHeight = (48 * resources.displayMetrics.density).toInt()
                        }
                        // Icons are loaded only from official external game-art URLs in the screens that need them.
                    }
                }
            }
            override fun getView(position: Int, convertView: View?, parent: android.view.ViewGroup): View =
                styledView(position, parent, false)
            override fun getDropDownView(position: Int, convertView: View?, parent: android.view.ViewGroup): View =
                styledView(position, parent, true)
        }
    }

    private fun currentMarket() = if (source.selectedItemPosition == 1) "seq" else "p2p"

    private fun saveMarket() {
        prefs.edit().putString("source", currentMarket()).apply()
    }

    private fun loadCrops() {
        val raw = prefs.getString(SflData.cropsKey(currentMarket()), "[]") ?: "[]"
        val fromApi = try {
            val a = JSONArray(raw)
            (0 until a.length()).mapNotNull { a.optString(it).takeIf { s -> s.isNotBlank() } }.distinct().sorted()
        } catch (_: Exception) { emptyList() }
        crops = if (fromApi.isNotEmpty()) fromApi else listOf("Pepper", "Blueberry")
        val previousWidget = prefs.getString("widget_item", "Pepper") ?: "Pepper"
        val previousAlarm = if (::cropForAlarm.isInitialized) cropForAlarm.selectedItem?.toString() else null
        val adapter = styledSpinnerAdapter(crops)
        if (::widgetItem.isInitialized) widgetItem.adapter = adapter
        if (::cropForAlarm.isInitialized) cropForAlarm.adapter = adapter
        if (::widgetItem.isInitialized) {
            val index = crops.indexOfFirst { it.equals(previousWidget, true) }
            widgetItem.setSelection(if (index >= 0) index else 0)
        }
        selectSpinner(if (::cropForAlarm.isInitialized) cropForAlarm else null, previousAlarm ?: previousWidget)
    }

    private fun refreshMaterialProfitSummary() {
        if (!::materialProfitSummary.isInitialized) return
        val includeP2pCosts = prefs.getBoolean("material_include_p2p_costs", true)
        val includeCoinCosts = prefs.getBoolean("material_include_tool_coins", true)
        val auditMode = prefs.getBoolean("calculation_audit_mode", true)
        val fee = currentFarmSaleFee()
        fun p2pPrice(name: String): Double? = findMaterialMarketItem(name)?.let { marketPriceFor(it) }
        fun recipeCost(toolName: String): Pair<Double?, String> {
            val recipe = when (toolName) {
                "Axe" -> emptyList()
                "Pickaxe" -> listOf("Wood" to 3.0)
                "Stone Pickaxe" -> listOf("Wood" to 3.0, "Stone" to 5.0)
                "Iron Pickaxe" -> listOf("Wood" to 3.0, "Iron" to 5.0)
                "Gold Pickaxe" -> listOf("Wood" to 3.0, "Gold" to 3.0)
                "Oil Drill" -> listOf("Wood" to 20.0, "Iron" to 9.0, "Leather" to 10.0)
                else -> emptyList()
            }
            if (recipe.isEmpty()) return 0.0 to "Ninguno"
            var total = 0.0
            val parts = mutableListOf<String>()
            for ((resource, amount) in recipe) {
                val price = p2pPrice(resource) ?: return null to "$amount $resource: precio API no disponible"
                total += amount * price
                parts += "$amount $resource × ${calcFmt(price)} = ${calcFmt(amount * price)}"
            }
            return total to parts.joinToString(" + ")
        }
        materialProfitSummary.text = materialProfitReferences.joinToString("\n\n") { ref ->
            val currentPrice = p2pPrice(ref.marketName)
            val feeNet = if (currentPrice != null && fee != null) currentPrice * (1.0 - fee.rate) else null
            val (recipeTotal, recipeDescription) = recipeCost(ref.toolName)
            buildString {
                append(ref.name).append(" · P2P: ").append(currentPrice?.let { calcFmt(it) } ?: "precio API no disponible")
                append("\nTiempo base: ").append(formatDurationMs(ref.timeSeconds * 1000.0))
                append(" · x").append(calcFmt(ref.multiplier)).append(" · nodos ").append(ref.nodes).append(" · stock ").append(ref.stock)
                append("\nVenta neta por unidad: ").append(feeNet?.let { calcFmt(it) + " FLOWER" } ?: "carga tu granja")
                append("\nReceta de ").append(ref.toolName).append(": ").append(recipeDescription)
                append("\nCoste P2P de receta por herramienta: ")
                append(if (!includeP2pCosts) "excluido" else recipeTotal?.let { calcFmt(it) + " FLOWER" } ?: "no disponible en API")
                append("\nCoins por herramienta: ")
                append(if (includeCoinCosts) "${ref.toolCoinCost} Coins" else "excluido")
                append("\n1 herramienta = 1 uso. El coste de receta se calcula con precios P2P actuales; las Coins se muestran aparte.")
                if (auditMode) {
                    append("\n\n[MODO DE REVISIÓN · ").append(ref.name.uppercase(java.util.Locale.ROOT)).append("]")
                    append("\nPrecio P2P usado: ").append(currentPrice?.let { calcFmt(it) + " FLOWER" } ?: "sin dato en API")
                    if (fee != null) {
                        append("\n").append(commissionAuditDetails(fee))
                        if (currentPrice != null) {
                            append("\nPrecio neto = precio P2P × (1 − comisión)")
                            append("\n").append(calcFmt(currentPrice)).append(" × (1 − ")
                                .append(calcFmt(fee.rate)).append(") = ").append(calcFmt(currentPrice * (1.0 - fee.rate))).append(" FLOWER/unidad")
                        }
                    } else {
                        append("\nComisión: pendiente; falta cargar una granja con isla identificada.")
                    }
                    append("\nCoste de receta = suma de (cantidad de cada material × precio P2P actual).")
                    append("\nDesglose de receta: ").append(recipeDescription)
                    append("\nTotal de receta por herramienta: ").append(recipeTotal?.let { calcFmt(it) + " FLOWER" } ?: "no calculable: falta algún precio P2P")
                    append("\nCoste de herramienta: ").append(ref.toolCoinCost).append(" Coins; se mantiene separado de FLOWER y no se convierte.")
                    append("\nLos checks solo muestran u ocultan estos costes; aún no alteran una ganancia final.")
                    append("\nRentabilidad por uso/hora/24 h: PENDIENTE. El cálculo todavía no tiene enlazada una cantidad de salida validada por uso de herramienta.")
                }
            }
        } + "\n\nHERRAMIENTAS Y STOCK\n" + toolReferences.joinToString("\n") { tool ->
            "${tool.name}: ${tool.coinCost} Coins · Materiales: ${tool.extraMaterials} · Stock: ${tool.stock} · Reposición diaria: ${if (tool.dailyRestock > 0) "+${tool.dailyRestock}" else "ninguna"} · Recolecta: ${tool.gathers} · 1 uso"
        }
        renderMaterialTable()
    }


    private fun renderMaterialTable() {
        if (!::materialTableContainer.isInitialized) return
        val includeP2pCosts = prefs.getBoolean("material_include_p2p_costs", true)
        val includeCoinCosts = prefs.getBoolean("material_include_tool_coins", true)
        val fee = currentFarmSaleFee()

        fun p2pPrice(name: String): Double? {
            val aliases = if (name.equals("Wood", true)) listOf("Wood", "Madera") else listOf(name)
            return aliases.firstNotNullOfOrNull { key ->
                findMaterialMarketItem(key)?.let { marketPriceFor(it) }
            }
        }

        val rows = ProductionProfitability.materials.map { material ->
            val nodeStats = material.nodeKey?.let { ProductionProfitability.placedNodeStats(this,it) }
            val computable = material.seconds != null && material.multiplier != null && nodeStats != null
            if (!computable) {
                SortableTableRow(
                    cells = listOf(
                        material.name, "Pendiente", "Pendiente", "Sin dato", "Pendiente",
                        "Pendiente", "Pendiente", "Pendiente",
                        "${material.stock} · +${material.restock}/día", "Pendiente"
                    ),
                    sortValues = List(10) { null }
                )
            } else {
                val seconds = material.seconds!!
                val multiplier = material.multiplier!!
                val nodes = nodeStats!!.first
                val baseEquivalents = nodeStats.second
                val cycles = kotlin.math.floor(86_400.0 / seconds).toInt()
                val unitsPerDay = cycles * baseEquivalents * multiplier
                val toolUses = cycles * nodes
                val marketPrice = p2pPrice(material.name)
                val netUnit = if (marketPrice != null && fee != null) marketPrice * (1.0 - fee.rate) else null

                val recipePerTool: Double? = if (material.recipeInputs.isEmpty()) {
                    0.0
                } else {
                    val inputCosts = material.recipeInputs.map { (resource, quantity) ->
                        p2pPrice(resource)?.times(quantity)
                    }
                    if (inputCosts.any { it == null }) null else inputCosts.filterNotNull().sum()
                }
                val recipeCostPerDay = if (recipePerTool != null) recipePerTool * toolUses else null
                val includedRecipeCost = if (!includeP2pCosts) 0.0 else recipeCostPerDay
                val gain = if (netUnit != null && includedRecipeCost != null) {
                    netUnit * unitsPerDay - includedRecipeCost
                } else null

                SortableTableRow(
                    cells = listOf(
                        material.name,
                        formatDurationMs(seconds * 1000.0),
                        formatTableNumber(unitsPerDay, 2) + " (" + formatTableNumber(baseEquivalents, 1) + " eq.)",
                        marketPrice?.let { "${formatTableNumber(it)} FLOWER" } ?: "Sin precio P2P",
                        netUnit?.let { "${formatTableNumber(it)} FLOWER" } ?: "Pendiente",
                        toolUses.toString(),
                        when {
                            !includeP2pCosts -> "Excluida"
                            recipeCostPerDay != null -> "${formatTableNumber(recipeCostPerDay)} FLOWER"
                            else -> "Faltan precios"
                        },
                        if (includeCoinCosts) "${material.coins.toLong() * toolUses} Coins" else "Oculto",
                        "${material.stock} · +${material.restock}/día",
                        gain?.let { (if (it >= 0) "+" else "") + formatTableNumber(it) + " FLOWER" } ?: "Pendiente"
                    ),
                    sortValues = listOf(
                        null, seconds.toDouble(), unitsPerDay, marketPrice, netUnit,
                        toolUses.toDouble(), recipeCostPerDay,
                        if (includeCoinCosts) material.coins.toDouble() * toolUses else null,
                        material.stock.toDouble(), gain
                    ),
                    imageUrls = mapOf(
                        0 to (findMaterialMarketItem(material.name)?.let {
                            OfficialSflAssets.marketplaceImageUrl(this, it)
                        } ?: OfficialSflAssets.resourceImageUrl(material.name).orEmpty())
                    ).filterValues { it.isNotBlank() }
                )
            }
        }

        materialTableContainer.removeAllViews()
        materialTableContainer.addView(screenLabel(
            "Orden inicial: mayor ganancia FLOWER / 24 h. Toca cualquier encabezado. Coins y recetas se muestran por separado; Coins nunca se convierten a FLOWER.",
            13f, 0xFFD0B991.toInt()
        ))
        renderSortableTable(
            materialTableContainer,
            listOf(
                "Material", "Tiempo base", "Producción / 24 h", "Venta P2P / ud.",
                "Venta neta / ud.", "Usos / 24 h", "Receta P2P / 24 h",
                "Coins / 24 h", "Stock tienda", "Ganancia FLOWER / 24 h"
            ),
            listOf(120, 110, 130, 130, 135, 105, 145, 115, 125, 155),
            rows,
            materialTableSortColumn,
            materialTableDescending,
            setOf(1, 2, 3, 4, 5, 6, 7, 8, 9)
        ) { column, descending ->
            materialTableSortColumn = column
            materialTableDescending = descending
        }
    }

    private fun refreshCropGrowthSummary() {
        if (!::cropGrowthSummary.isInitialized) return
        val fee = currentFarmSaleFee()
        val auditMode = prefs.getBoolean("calculation_audit_mode", true)
        cropGrowthSummary.text = cropGrowthReferences.joinToString("\n") { crop ->
            val price = findMaterialMarketItem(crop.name)?.let { marketPriceFor(it) }
            val net = if (price != null && fee != null) price * (1.0 - fee.rate) else null
            val secondsPerDay = 24.0 * 60.0 * 60.0
            val completeHarvests = kotlin.math.floor(secondsPerDay / crop.timeSeconds.toDouble()).toInt()
            val cyclesPerHour = 3600.0 / crop.timeSeconds.toDouble()
            val theoreticalCyclesPerDay = secondsPerDay / crop.timeSeconds.toDouble()
            buildString {
                append(crop.tier).append(" · ").append(crop.name).append(" — ").append(formatDurationMs(crop.timeSeconds * 1000.0))
                append(" · ").append(crop.availability)
                if (price != null) append(" · P2P ").append(calcFmt(price))
                if (net != null) append(" · neto ").append(calcFmt(net))
                if (auditMode) {
                    append("\n[MODO DE REVISIÓN]")
                    append("\nCosechas reales en 24 h con replantación inmediata = floor(86 400 ÷ tiempo de crecimiento)")
                    append("\nfloor(86 400 ÷ ").append(crop.timeSeconds).append(") = ").append(completeHarvests)
                    append("\nCiclos por hora = 3 600 ÷ ").append(crop.timeSeconds)
                        .append(" = ").append(calcFmt(cyclesPerHour)).append(" ciclos/h")
                    append("\nTasa teórica en 24 h = 86 400 ÷ ").append(crop.timeSeconds)
                        .append(" = ").append(calcFmt(theoreticalCyclesPerDay)).append(" ciclos equivalentes")
                    append("\nPara la producción efectiva de una parcela durante las primeras 24 h se cuentan solo los ciclos completos: se cosecha y se replanta inmediatamente. La tasa fraccionaria se muestra solo como promedio matemático, no como cosechas reales.")
                    if (price != null) {
                        append("\nPrecio neto unitario = precio P2P × (1 − comisión)")
                        if (fee != null) {
                            append("\n").append(calcFmt(price)).append(" × (1 − ").append(calcFmt(fee.rate))
                                .append(") = ").append(calcFmt(net ?: 0.0)).append(" FLOWER")
                        } else {
                            append("\nNo se sustituye la comisión: falta cargar una granja.")
                        }
                    } else {
                        append("\nPrecio P2P: no disponible en el catálogo/API actual.")
                    }
                    append("\nFórmula objetivo de beneficio/24 h = (cosechas completas × unidades por cosecha × precio neto) − (cosechas completas × coste de siembra por cosecha).")
                    append("\nBeneficio final: PENDIENTE. Falta enlazar a esta fórmula las unidades reales por parcela/cosecha y el coste de siembra correspondiente.")
                }
            }
        } + "\n\nLos precios P2P vienen de la API/catálogo. El neto aplica la comisión de la granja. La producción efectiva de 24 h cuenta cosechas completas y replanta inmediatamente cada parcela; la tasa fraccionaria se muestra aparte como promedio teórico." +
            "\n\n" + ProductionProfitability.report(this, fee?.rate)
        refreshCropTable()
    }

    private fun findMaterialMarketItem(name: String): MarketplaceItem? {
        val resources = MarketplaceCatalog.fromOfficialResources(this)
        val remote = MarketplaceCatalog.read(
            this,
            prefs.getString("marketplace_catalog", "[]") ?: "[]",
            MarketplaceCatalog.tradeResourceNames(this)
        )
        return (resources + remote).firstOrNull { it.name.equals(name, true) }
    }

    private fun findWidgetMarketItem(name: String): MarketplaceItem? {
        if (currentMarket() != "p2p") return null
        val resources = MarketplaceCatalog.fromOfficialResources(this)
        val nfts = MarketplaceCatalog.fromOfficialNfts(this)
        val remote = MarketplaceCatalog.read(this, prefs.getString("marketplace_catalog", "[]") ?: "[]", MarketplaceCatalog.tradeResourceNames(this))
        return (resources + nfts + remote).firstOrNull { it.name.equals(name, true) }
    }

    private fun updateWidgetItemOptions(items: List<MarketplaceItem>) {
        if (!::widgetItem.isInitialized) return
        val selected = widgetItem.selectedItem?.toString() ?: prefs.getString("widget_item", "Pepper") ?: "Pepper"
        val names = (crops + items.map { it.name }).distinct().sorted()
        widgetItem.adapter = styledSpinnerAdapter(names)
        val index = names.indexOfFirst { it.equals(selected, true) }
        widgetItem.setSelection(if (index >= 0) index else 0)
    }

    private fun selectSpinner(spinner: Spinner?, value: String) {
        if (spinner == null) return
        val index = crops.indexOfFirst { it.equals(value, true) }
        spinner.setSelection(if (index >= 0) index else 0)
    }

    private fun loadWidgetSettings() {
        val selected = prefs.getString("widget_item", "Pepper") ?: "Pepper"
        val index = crops.indexOfFirst { it.equals(selected, true) }
        widgetItem.setSelection(if (index >= 0) index else 0)
        historyPeriod.setSelection(periodKeys.indexOf(prefs.getString("history_period", "24h")).coerceAtLeast(0))
    }

    private fun refreshAlarmList() {
        if (!::alarmList.isInitialized) return
        alarmList.removeAllViews()
        val all = SflData.alarms(this)
        var visible = 0
        for (i in 0 until all.length()) {
            val alarm = all.optJSONObject(i) ?: continue
            val id = alarm.optString("id")
            val crop = alarm.optString("crop")
            val kind = alarm.optString("kind")
            val target = alarm.optDouble("target")
            val market = alarm.optString("market", "p2p")
            if (market != currentMarket()) continue
            visible++
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(10), dp(8), dp(8), dp(8))
                background = screenCard()
            }
            val check = CheckBox(this).apply {
                text = "$crop · ${if (kind == "buy") "Compra ≤" else "Venta ≥"} ${fmt(target)}"
                isChecked = alarm.optBoolean("enabled", true)
                setTextColor(0xFF334638.toInt())
                setOnCheckedChangeListener { _, checked ->
                    updateAlarm(id) { it.put("enabled", checked).put("armed", true) }
                }
            }
            val delete = Button(this).apply {
                text = "Eliminar"
                isAllCaps = false
                textSize = 14f
                setTextColor(0xFFFFEBD0.toInt())
                background = android.graphics.drawable.GradientDrawable().apply {
                    setColor(0xFF70423A.toInt()); cornerRadius = dp(10).toFloat()
                    setStroke(dp(1), 0xFFB78D50.toInt())
                }
                setPadding(dp(12), dp(9), dp(12), dp(9))
                setOnClickListener {
                    val latest = SflData.alarms(this@MainActivity)
                    val kept = JSONArray()
                    for (j in 0 until latest.length()) {
                        val a = latest.optJSONObject(j) ?: continue
                        if (a.optString("id") != id) kept.put(a)
                    }
                    SflData.saveAlarms(this@MainActivity, kept)
                    refreshAlarmList()
                    SflWidgetProvider.updateAll(this@MainActivity)
                }
            }
            row.addView(check, LinearLayout.LayoutParams(0, -2, 1f))
            row.addView(delete)
            applyReadableTheme(row)
            alarmList.addView(row, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = 5 })
        }
        if (visible == 0) {
            alarmList.addView(TextView(this).apply {
                text = "No hay alarmas para este mercado."
                setTextColor(0xFF71806B.toInt())
            })
        }
    }

    private fun updateAlarm(id: String, change: (org.json.JSONObject) -> Unit) {
        val all = SflData.alarms(this)
        for (i in 0 until all.length()) {
            val alarm = all.optJSONObject(i) ?: continue
            if (alarm.optString("id") == id) change(alarm)
        }
        SflData.saveAlarms(this, all)
        SflWidgetProvider.updateAll(this)
    }

    override fun onResume() {
        super.onResume()
        if (!::updateLabel.isInitialized) return
        val updated = prefs.getLong("updated", 0L)
        updateLabel.text = if (updated == 0L) "Sin datos" else "Actualizado: " +
            java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()).format(java.util.Date(updated))
        errorLabel.text = prefs.getString("last_error", "") ?: ""
        loadCrops()
        refreshAlarmList()

        if (selectedSectionIndex == 1 || selectedSectionIndex == 10) {
            val latestUpdate = prefs.getLong("updated", 0L)
            if (latestUpdate > marketRenderedUpdatedAt) refreshMarketItems()
        }
        if (selectedSectionIndex == 0 || selectedSectionIndex == 2) refreshFarmSummary()
        if (selectedSectionIndex == 6) refreshMaterialProfitSummary()
        if (selectedSectionIndex == 4) refreshCropGrowthSummary()
        if (selectedSectionIndex == 5) renderAnimalProgressionTable()
    }

    override fun onDestroy() {
        pendingMarketSearch?.let { marketSearchHandler.removeCallbacks(it) }
        pendingMarketSearch = null
        super.onDestroy()
    }

    private data class FarmSaleFee(
        val rate: Double,
        val island: String,
        val vipActive: Boolean,
        val tradingShrineActive: Boolean
    )

    private fun commissionAuditDetails(fee: FarmSaleFee): String {
        val baseRate = when (fee.island.lowercase(java.util.Locale.ROOT)) {
            "basic" -> 1.0
            "spring" -> 0.55
            "desert" -> 0.25
            "volcano", "swamp", "spooky", "crystal", "galaxy", "marble" -> 0.15
            else -> fee.rate
        }
        val afterVip = if (fee.vipActive) baseRate * 0.5 else baseRate
        val shrineReduction = if (fee.tradingShrineActive) 0.025 else 0.0
        val calculated = (afterVip - shrineReduction).coerceAtLeast(0.0)
        return buildString {
            append("CÁLCULO DE COMISIÓN P2P\n")
            append("Isla: ").append(fee.island).append("\n")
            append("1) Tasa base de la isla = ").append(calcFmt(baseRate * 100.0)).append("%\n")
            append("2) VIP: ")
            if (fee.vipActive) {
                append("activo → tasa base × 0.5 = ").append(calcFmt(afterVip * 100.0)).append("%")
            } else {
                append("inactivo → se conserva ").append(calcFmt(afterVip * 100.0)).append("%")
            }
            append("\n")
            append("3) Trading Shrine: ").append(if (fee.tradingShrineActive) "activo → restar 2.5 puntos porcentuales" else "inactivo → restar 0").append("\n")
            append("Comisión final = max(0, tasa tras VIP − reducción Shrine)\n")
            append(calcFmt(afterVip * 100.0)).append("% − ").append(calcFmt(shrineReduction * 100.0))
                .append("% = ").append(calcFmt(calculated * 100.0)).append("%")
            append("\nComisión utilizada por el programa: ").append(calcFmt(fee.rate * 100.0)).append("%")
        }
    }

    private fun hasActiveTradingShrine(farm: org.json.JSONObject, now: Long): Boolean {
        val interior = farm.optJSONObject("interior")
        val surfaces = listOf(
            farm.optJSONObject("collectibles"),
            farm.optJSONObject("home")?.optJSONObject("collectibles"),
            interior?.optJSONObject("ground")?.optJSONObject("collectibles"),
            interior?.optJSONObject("level_one")?.optJSONObject("collectibles")
        )
        val durationMs = 30L * 24L * 60L * 60L * 1000L
        for (surface in surfaces) {
            val placements = surface?.optJSONArray("Trading Shrine") ?: continue
            for (i in 0 until placements.length()) {
                val placement = placements.optJSONObject(i) ?: continue
                val createdAt = farmNumber(placement.opt("createdAt"))?.toLong() ?: continue
                val extension = farmNumber(placement.opt("extendedMs"))?.toLong() ?: 0L
                if (createdAt + durationMs + extension > now) return true
            }
        }
        return false
    }

    private fun currentFarmSaleFee(): FarmSaleFee? {
        val raw = prefs.getString("farm_profile_json", null) ?: return null
        val response = try { org.json.JSONObject(raw) } catch (_: Exception) { return null }
        val farm = farmState(response)
        val island = farm.optJSONObject("island")?.optString("type")
            ?.lowercase(java.util.Locale.ROOT)?.takeIf { it.isNotBlank() } ?: return null
        val baseRate = when (island) {
            "basic" -> 1.0
            "spring" -> 0.55
            "desert" -> 0.25
            "volcano", "swamp", "spooky", "crystal", "galaxy", "marble" -> 0.15
            else -> return null
        }
        val now = System.currentTimeMillis()
        val vipExpiry = farmNumber(farm.optJSONObject("vip")?.opt("expiresAt"))?.toLong() ?: 0L
        val vipActive = vipExpiry > now
        val tradingShrine = hasActiveTradingShrine(farm, now)
        var rate = if (vipActive) baseRate * 0.5 else baseRate
        if (tradingShrine) rate -= 0.025
        return FarmSaleFee(rate.coerceAtLeast(0.0), island, vipActive, tradingShrine)
    }


    private fun formatDurationMs(durationMs: Double): String {
        if (!durationMs.isFinite() || durationMs <= 0.0) return "—"
        val totalMinutes = (durationMs / 60_000.0).toLong()
        val days = totalMinutes / 1440
        val hours = (totalMinutes % 1440) / 60
        val minutes = totalMinutes % 60
        return buildString {
            if (days > 0) append(days).append(" d ")
            if (hours > 0 || days > 0) append(hours).append(" h ")
            append(minutes).append(" min")
        }.trim()
    }

    private fun saveCalculationAudit(
        module: String,
        title: String,
        status: String,
        inputs: List<String>,
        steps: List<String>,
        result: String,
        warnings: List<String> = emptyList()
    ) {
        if (!prefs.getBoolean("calculation_audit_mode", true)) return
        CalculationAuditStore.add(
            context = this,
            module = module,
            title = title,
            status = status,
            inputs = inputs,
            steps = steps,
            result = result,
            warnings = warnings
        )
        updateCalculationAuditStatus()
    }

    private fun saveMaterialAuditSnapshot() {
        if (!prefs.getBoolean("calculation_audit_mode", true)) {
            Toast.makeText(this, "Activa el modo de revisión para guardar la auditoría.", Toast.LENGTH_SHORT).show()
            return
        }
        if (!::materialProfitSummary.isInitialized) return
        val details = materialProfitSummary.text.toString()
        val warnings = details.lines().filter {
            val line = it.lowercase(java.util.Locale.ROOT)
            line.contains("pendiente") || line.contains("no disponible") ||
                line.contains("no calculable") || line.contains("falta")
        }.distinct().toMutableList()
        warnings += "La cantidad exacta obtenida por uso de herramienta continúa pendiente de validar; no se inventa una producción."
        saveCalculationAudit(
            module = "Materiales y herramientas",
            title = "Auditoría de referencias y costes",
            status = if (warnings.isEmpty()) "OK" else "INCOMPLETO",
            inputs = listOf(
                "Coste P2P de recetas: " + if (prefs.getBoolean("material_include_p2p_costs", true)) "incluido" else "excluido",
                "Coins de herramientas: " + if (prefs.getBoolean("material_include_tool_coins", true)) "incluidas por separado" else "excluidas",
                "Comisión de la granja: " + (currentFarmSaleFee()?.let { calcFmt(it.rate * 100.0) + "%" } ?: "no disponible")
            ),
            steps = details.lines().filter { it.isNotBlank() },
            result = "Se guardó la información disponible. No se calcula beneficio por uso/hora/24 h mientras falte validar la cantidad obtenida por uso de cada herramienta.",
            warnings = warnings
        )
        Toast.makeText(this, "Auditoría de materiales guardada.", Toast.LENGTH_SHORT).show()
    }

    private fun saveCropAuditSnapshot() {
        if (!prefs.getBoolean("calculation_audit_mode", true)) {
            Toast.makeText(this, "Activa el modo de revisión para guardar la auditoría.", Toast.LENGTH_SHORT).show()
            return
        }
        if (!::cropGrowthSummary.isInitialized) return
        val details = cropGrowthSummary.text.toString()
        val warnings = details.lines().filter {
            val line = it.lowercase(java.util.Locale.ROOT)
            line.contains("pendiente") || line.contains("no disponible") ||
                line.contains("falta") || line.contains("no se sustituye")
        }.distinct().toMutableList()
        warnings += "Faltan unidades producidas por parcela/cosecha y coste de siembra para calcular el beneficio real."
        saveCalculationAudit(
            module = "Cultivos",
            title = "Auditoría de ciclos de 24 horas",
            status = if (warnings.isEmpty()) "OK" else "INCOMPLETO",
            inputs = listOf(
                "Ventana de simulación: 24 horas",
                "Regla: cosechar y replantar inmediatamente al completar cada ciclo",
                "Comisión de la granja: " + (currentFarmSaleFee()?.let { calcFmt(it.rate * 100.0) + "%" } ?: "no disponible")
            ),
            steps = details.lines().filter { it.isNotBlank() },
            result = "Se guardaron tiempos y ciclos completos de 24 h. El beneficio todavía no se calcula cuando faltan unidades por cosecha o coste de siembra.",
            warnings = warnings
        )
        Toast.makeText(this, "Auditoría de cultivos guardada.", Toast.LENGTH_SHORT).show()
    }

    private fun updateCalculationAuditStatus() {
        if (!::calculationAuditStatus.isInitialized) return
        val records = CalculationAuditStore.entries(this)
        val enabled = prefs.getBoolean("calculation_audit_mode", true)
        calculationAuditStatus.text = buildString {
            append(if (enabled) "Modo de revisión activado" else "Modo de revisión desactivado")
            append(" · ").append(records.size).append(" registros guardados.")
            records.firstOrNull()?.let {
                append("\nÚltimo: ").append(it.module).append(" · ").append(it.title)
            }
            append("\nEl historial conserva entradas, fórmulas, sustituciones, resultados y datos faltantes.")
        }
    }

    private fun showCalculationAuditHistory() {
        val entries = CalculationAuditStore.entries(this)
        if (entries.isEmpty()) {
            Toast.makeText(
                this,
                "Todavía no hay cálculos guardados. Usa los botones de auditoría de materiales/cultivos o VER CÁLCULO EXACTO.",
                Toast.LENGTH_LONG
            ).show()
            return
        }
        val labels = entries.map { entry ->
            val date = java.text.DateFormat.getDateTimeInstance(
                java.text.DateFormat.SHORT,
                java.text.DateFormat.SHORT
            ).format(java.util.Date(entry.createdAt))
            date + " · " + entry.module + " · " + entry.title + " · " + entry.status
        }.toTypedArray()

        android.app.AlertDialog.Builder(this)
            .setTitle("Historial de depuración")
            .setItems(labels) { _, which ->
                val entry = entries[which]
                val details = CalculationAuditStore.format(entry)
                val body = ScrollView(this).apply {
                    addView(TextView(this@MainActivity).apply {
                        text = details
                        textSize = 15f
                        setTextColor(0xFFFFEBD0.toInt())
                        setPadding(dp(18), dp(16), dp(18), dp(16))
                        setTextIsSelectable(true)
                    })
                }
                android.app.AlertDialog.Builder(this)
                    .setTitle(entry.module + " · " + entry.title)
                    .setView(body)
                    .setNeutralButton("Copiar") { _, _ ->
                        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
                        clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Auditoría AlarmaSFL", details))
                        Toast.makeText(this, "Desglose copiado.", Toast.LENGTH_SHORT).show()
                    }
                    .setPositiveButton("Cerrar", null)
                    .show()
            }
            .setNegativeButton("Cerrar", null)
            .show()
    }

    private fun confirmClearCalculationAuditHistory() {
        android.app.AlertDialog.Builder(this)
            .setTitle("Borrar historial de depuración")
            .setMessage("Se eliminarán los registros locales de fórmulas y resultados. Esto no modifica alarmas, precios ni historial de mercado.")
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Borrar") { _, _ ->
                CalculationAuditStore.clear(this)
                updateCalculationAuditStatus()
                Toast.makeText(this, "Historial de depuración borrado.", Toast.LENGTH_SHORT).show()
            }
            .show()
    }

    private fun calcFmt(value: Double): String = if (!value.isFinite()) "--" else "%.8f".format(java.util.Locale.US, value).trimEnd('0').trimEnd('.')

    private fun fmt(value: Double): String = when {
        value >= 100 -> "%.1f".format(value)
        value >= 1 -> "%.3f".format(value)
        else -> "%.4f".format(value)
    }
}
