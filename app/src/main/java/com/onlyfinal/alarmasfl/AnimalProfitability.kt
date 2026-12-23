package com.onlyfinal.alarmasfl

/**
 * Animal feed audit based on the user's Excel values.
 * Only Chicken has a complete, user-confirmed profitability block in the recovered workbook data.
 * Other animal facts are reference information; missing profitability is never inferred.
 */
object AnimalProfitability {
    data class AnimalInfo(
        val name: String,
        val purchaseCoins: Int,
        val unlockLevel: Int,
        val home: String,
        val ration: Int,
        val sleepHours: Int = 24
    )

    data class FeedOption(
        val name: String,
        val xpPerUnit: Double,
        val unitsFor320Xp: Double,
        val unitCost: Double,
        val total: Double,
        val profit: Double
    )

    val animals = listOf(
        AnimalInfo("Gallina", 50, 6, "Hen House", 1),
        AnimalInfo("Vaca", 100, 14, "Cow Shed", 5),
        AnimalInfo("Oveja", 120, 18, "Sheep Farm", 3),
        AnimalInfo("Cerdo", 100, 30, "Pigpen", 1)
    )

    // Valores transcritos del bloque de Gallina del Excel del usuario.
    val chickenFeeds = listOf(
        FeedOption("Maíz", 10.0, 32.0, 0.4576, -0.2878, -0.309025),
        FeedOption("Trigo", 20.0, 16.0, 0.2544, -0.0846, -0.105825),
        FeedOption("Barley", 30.0, 10.66666667, 0.216533333, -0.046733333, -0.067958333),
        FeedOption("Mix", 80.0, 4.0, 0.202, -0.0322, -0.053425)
    )

    data class BeetleFeed(
        val color: String,
        val xp: Int,
        val cost: Double,
        val costPerLevel: Double
    )

    // Los escarabajos también son comida. XP y costes transcritos de la tabla del usuario.
    // Se mantienen separados de las comidas normales: los bonus de XP de comida no se aplican a escarabajos.
    val beetleFeeds = listOf(
        BeetleFeed("Verde", 100, 0.1616, 0.51712),
        BeetleFeed("Azul", 200, 0.15, 0.24),
        BeetleFeed("Morado", 400, 0.2942, 0.23536),
        BeetleFeed("Amarillo", 800, 0.5593, 0.22372)
    )

    // Ciclo base de sueño/producción animal confirmado: 24 horas.
    const val BASE_ANIMAL_SLEEP_HOURS = 24


    data class PigFeedXp(
        val food: String,
        val level0to2: Int,
        val level3to5: Int,
        val level6to9: Int,
        val level10to15: Int
    )

    // Tabla de XP del cerdo recuperada de primeras crypto.txt.
    val pigFeedXp = listOf(
        PigFeedXp("Basic Slop", 60, 10, 10, 10),
        PigFeedXp("Hearty Slop", 10, 60, 20, 20),
        PigFeedXp("Rich Slop", 20, 20, 60, 30),
        PigFeedXp("Gourmet Slop", 30, 30, 30, 80)
    )

    // Costes unitarios P2P de ingredientes recogidos en el Excel.
    val ingredientPrices = linkedMapOf(
        "Maíz" to 0.0143,
        "Trigo" to 0.0159,
        "Barley" to 0.0203,
        "Mix" to 0.0505
    )

    private fun fmt(value: Double): String =
        String.format(java.util.Locale.US, "%.9f", value).trimEnd('0').trimEnd('.')

    fun bestChickenFood(): FeedOption = chickenFeeds.maxByOrNull { it.profit }!!

    fun comparisonReport(): String = buildString {
        append("EVALUADOR DE COMIDA · GALLINA\n")
        append("Objetivo del bloque Excel: 320 XP. Se conservan las cifras originales, sin recalcular ni corregir sus columnas.\n\n")
        append("ALIMENTO | XP/UNIDAD | UNIDADES | COSTE | TOTAL | PROFIT\n")
        chickenFeeds.forEach { feed ->
            append(feed.name).append(" | ")
                .append(fmt(feed.xpPerUnit)).append(" | ")
                .append(fmt(feed.unitsFor320Xp)).append(" | ")
                .append(fmt(feed.unitCost)).append(" | ")
                .append(fmt(feed.total)).append(" | ")
                .append(fmt(feed.profit)).append('\n')
        }
        val best = bestChickenFood()
        append("\nMEJOR OPCIÓN SEGÚN PROFIT: ").append(best.name).append('\n')
        append("Profit registrado en Excel: ").append(fmt(best.profit)).append(" FLOWER.\n")
        append("Todas las opciones quedan negativas; ").append(best.name)
            .append(" es la que genera la menor pérdida según esa columna.\n\n")
        append("PRECIOS DE INGREDIENTES DEL EXCEL\n")
        ingredientPrices.forEach { (name, price) ->
            append("• ").append(name).append(": ").append(fmt(price)).append(" FLOWER/unidad\n")
        }
        append("\nPRODUCTO REGISTRADO\n")
        append("Huevo: valor 0.029 FLOWER · cantidad 5.4 · total 0.156 FLOWER (dato transcrito por separado).\n")
        append("No se fuerza este dato a cuadrar con las columnas Total/Profit de la tabla de comida: el bloque recuperado no contiene una fórmula inequívoca para reconciliarlos.\n\n")
        append("OTROS ANIMALES\n")
        animals.drop(1).forEach { animal ->
            append("• ").append(animal.name).append(": ").append(animal.purchaseCoins)
                .append(" Coins · desbloqueo nivel ").append(animal.unlockLevel)
                .append(" · edificio: ").append(animal.home)
                .append(" · ración: ").append(animal.ration)
                .append(" · sueño base: ").append(animal.sleepHours).append(" h")
                .append(" · rentabilidad detallada pendiente de enlazar a producción y precios exactos.\\n")
        }
        append("\\nXP DE COMIDA DEL CERDO POR NIVEL\\n")
        append("Comida | Nivel 0–2 | Nivel 3–5 | Nivel 6–9 | Nivel 10–15\\n")
        pigFeedXp.forEach { row ->
            append(row.food).append(" | ").append(row.level0to2).append(" | ")
                .append(row.level3to5).append(" | ").append(row.level6to9).append(" | ")
                .append(row.level10to15).append(" XP\\n")
        }
        append("Favorita por tramo: Basic Slop, Hearty Slop, Rich Slop y Gourmet Slop.\\n")
        append("La XP se toma del nivel ACTUAL del animal antes de alimentarlo.\\n")
        append("\nDATOS DE GALLINA\n")
        append("• Compra: 50 Coins · desbloqueo nivel 6 · edificio: Hen House.\n")
        append("• XP objetivo del bloque Excel: 320.\n")
        append("• El botón ordena por la columna Profit del Excel (mayor valor = menor pérdida/mejor resultado), no por el menor coste de comida.\n")
        append("• No se proyecta beneficio diario ni producción de huevos por animal hasta recuperar el intervalo y las cantidades exactas de producción de la hoja.\n")
    }

    fun showBestFoodDialog(context: Context) {
        val best = bestChickenFood()
        val details = buildString {
            append("Comparación de las 4 comidas para 320 XP:\n\n")
            chickenFeeds.sortedByDescending { it.profit }.forEachIndexed { index, feed ->
                append(index + 1).append(". ").append(feed.name)
                    .append(" — Profit ").append(fmt(feed.profit)).append(" FLOWER\n")
            }
            append("\nMejor: ").append(best.name)
                .append("\nProfit: ").append(fmt(best.profit)).append(" FLOWER")
            append("\n\nLas cuatro opciones tienen pérdida en el Excel; Mix es la menos desfavorable.")
        }
        android.app.AlertDialog.Builder(context)
            .setTitle("Evaluador de comida y escarabajos")
            .setMessage(details)
            .setPositiveButton("Entendido", null)
            .show()
    }
}
