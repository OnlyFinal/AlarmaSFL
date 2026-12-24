package com.onlyfinal.alarmasfl

import android.app.Activity
import android.content.Intent
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.TextView

class FishingActivity : Activity() {
    private lateinit var searchInput: EditText
    private lateinit var seasonFilter: Spinner
    private lateinit var baitFilter: Spinner
    private lateinit var resultCount: TextView
    private lateinit var fishContainer: LinearLayout

    private val pageBackground = 0xFFF1E8D2.toInt()
    private val cardBackground = 0xFFFFFCF4.toInt()
    private val textPrimary = 0xFF263B2D.toInt()
    private val textSecondary = 0xFF71806B.toInt()
    private val green = 0xFF355B3E.toInt()
    private val borderColor = 0xFFD1C5A9.toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(16), dp(16), dp(24))
            setBackgroundColor(pageBackground)
        }

        root.addView(text("🎣  GUÍA DE PESCA", 24f, green, bold = true))
        root.addView(text(
            "Sunflower Land · Datos de ${FishingData.SOURCE_NAME}",
            12f,
            textSecondary
        ))
        root.addView(text(
            "Consulta los peces por temporada, cebo y objetos que les gustan.",
            13f,
            textPrimary
        ))

        searchInput = EditText(this).apply {
            hint = "Buscar pez u objeto que le gusta…"
            textSize = 15f
            setSingleLine(true)
            setTextColor(textPrimary)
            setHintTextColor(textSecondary)
            inputType = android.text.InputType.TYPE_CLASS_TEXT
            setPadding(dp(12), dp(10), dp(12), dp(10))
            background = rounded(cardBackground, borderColor)
        }
        root.addView(searchInput, matchWidth().apply { topMargin = dp(12) })

        root.addView(text("Temporada", 12f, textSecondary, bold = true))
        seasonFilter = filterSpinner(listOf("Todas") + FishingData.seasons)
        root.addView(seasonFilter, matchWidth())

        root.addView(text("Cebo de captura", 12f, textSecondary, bold = true))
        baitFilter = filterSpinner(listOf("Todos") + FishingData.baits)
        root.addView(baitFilter, matchWidth())

        resultCount = text("", 12f, textSecondary, bold = true)
        root.addView(resultCount)

        fishContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        root.addView(fishContainer, matchWidth())

        root.addView(sectionHeading("MARINE MARVELS"))
        root.addView(text(
            "La guía original enumera estos ocho peces especiales, pero no incluye aquí sus fuentes de piezas, probabilidades ni recetas de captura.",
            12f,
            textSecondary
        ))
        val marvelRows = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, dp(6), 0, 0)
        }
        FishingData.marineMarvels.chunked(2).forEach { pair ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            pair.forEach { name ->
                val cell = TextView(this).apply {
                    text = "✦  $name"
                    textSize = 13f
                    setTextColor(textPrimary)
                    setPadding(dp(10), dp(10), dp(8), dp(10))
                    background = rounded(cardBackground, borderColor)
                }
                row.addView(cell, LinearLayout.LayoutParams(0, -2, 1f).apply {
                    setMargins(0, dp(3), dp(6), dp(3))
                })
            }
            if (pair.size == 1) row.addView(View(this), LinearLayout.LayoutParams(0, 1, 1f))
            marvelRows.addView(row)
        }
        root.addView(marvelRows, matchWidth())

        root.addView(sectionHeading("FUENTE"))
        root.addView(text(
            "Catálogo transcrito de la Fishing Guide de ChuckFresco. El campo «cebo de mercado» conserva lo indicado por esa fuente y no representa una garantía de captura.",
            11f,
            textSecondary
        ))
        val sourceButton = android.widget.Button(this).apply {
            text = "Abrir guía original de ChuckFresco"
            isAllCaps = false
            setTextColor(0xFFFFF8E9.toInt())
            background = rounded(green, green)
            setOnClickListener {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(FishingData.SOURCE_URL)))
            }
        }
        root.addView(sourceButton, matchWidth().apply { topMargin = dp(8) })

        searchInput.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) { renderFish() }
            override fun afterTextChanged(s: Editable?) {}
        })
        val filterListener = object : AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: AdapterView<*>?) {}
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) { renderFish() }
        }
        seasonFilter.onItemSelectedListener = filterListener
        baitFilter.onItemSelectedListener = filterListener

        setContentView(ScrollView(this).apply {
            setBackgroundColor(pageBackground)
            isFillViewport = true
            addView(root)
        })
        renderFish()
    }

    private fun renderFish() {
        if (!::fishContainer.isInitialized) return
        val query = searchInput.text.toString().trim().lowercase(java.util.Locale.ROOT)
        val season = seasonFilter.selectedItem?.toString() ?: "Todas"
        val bait = baitFilter.selectedItem?.toString() ?: "Todos"

        val filtered = FishingData.fish.filter { fish ->
            val matchesSearch = query.isBlank() ||
                fish.name.lowercase(java.util.Locale.ROOT).contains(query) ||
                fish.likes.any { it.lowercase(java.util.Locale.ROOT).contains(query) } ||
                fish.marketBaits.any { it.lowercase(java.util.Locale.ROOT).contains(query) }
            val matchesSeason = season == "Todas" || fish.seasons.contains(season)
            val matchesBait = bait == "Todos" || fish.baits.contains(bait)
            matchesSearch && matchesSeason && matchesBait
        }

        resultCount.text = "${filtered.size} de ${FishingData.fish.size} peces"
        fishContainer.removeAllViews()
        if (filtered.isEmpty()) {
            fishContainer.addView(text("No hay peces que coincidan con esos filtros.", 13f, textSecondary))
            return
        }
        filtered.forEach { fish -> fishContainer.addView(fishCard(fish), matchWidth().apply {
            bottomMargin = dp(8)
        }) }
    }

    private fun fishCard(fish: FishingFish): LinearLayout {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(13), dp(10), dp(13), dp(11))
            background = rounded(cardBackground, borderColor)
        }
        card.addView(text(fish.name, 17f, green, bold = true))
        addDetail(card, "Temporada", fish.seasons.joinToString(", "))
        addDetail(card, "Cebos", fish.baits.joinToString(", "))
        addDetail(card, "Le gusta", fish.likes.joinToString(", "))
        addDetail(
            card,
            "Cebo de mercado",
            if (fish.marketBaits.isEmpty()) "No indicado en la guía" else fish.marketBaits.joinToString(", ")
        )
        return card
    }

    private fun addDetail(parent: LinearLayout, title: String, value: String) {
        parent.addView(TextView(this).apply {
            text = "$title: $value"
            textSize = 12f
            setTextColor(textPrimary)
            setPadding(0, dp(4), 0, 0)
        })
    }

    private fun sectionHeading(value: String) = TextView(this).apply {
        text = value
        textSize = 14f
        setTextColor(0xFFFFF8E9.toInt())
        setTypeface(null, Typeface.BOLD)
        setPadding(dp(12), dp(10), dp(12), dp(10))
        background = rounded(green, green)
        layoutParams = matchWidth().apply { topMargin = dp(18) }
    }

    private fun text(
        value: String,
        size: Float,
        color: Int,
        bold: Boolean = false
    ) = TextView(this).apply {
        text = value
        textSize = size
        setTextColor(color)
        if (bold) setTypeface(null, Typeface.BOLD)
        setPadding(0, dp(5), 0, dp(4))
    }

    private fun filterSpinner(items: List<String>) = Spinner(this).apply {
        adapter = ArrayAdapter(
            this@FishingActivity,
            android.R.layout.simple_spinner_item,
            items
        ).also { it.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item) }
        background = rounded(cardBackground, borderColor)
        setPadding(dp(8), dp(3), dp(8), dp(3))
    }

    private fun rounded(color: Int, stroke: Int) = GradientDrawable().apply {
        setColor(color)
        cornerRadius = dp(11).toFloat()
        setStroke(dp(1), stroke)
    }

    private fun matchWidth() = LinearLayout.LayoutParams(-1, -2)

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()
}