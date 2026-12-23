package com.onlyfinal.alarmasfl

/** 15-level progression transcribed from the user's PrimerasCripto reference. */
object AnimalProgressionData {
    data class Produce(val name: String, val quantity: Double)
    data class FoodOption(
        val name: String,
        val xpPerPortion: Int,
        val portions: Double,
        val favorite: Boolean
    )
    data class Level(
        val level: Int,
        val xp: Int,
        val cumulativeXp: Int,
        val produce: List<Produce>,
        val foods: List<FoodOption>
    )

    private data class Profile(
        val xp: List<Int>,
        val produce: Map<String, List<Int>>,
        val foodXp: Map<String, List<Int>>
    )

    private val standardFoods = linkedMapOf(
        "Kernel Blend" to listOf(60, 10, 10, 10),
        "Hay" to listOf(10, 60, 20, 20),
        "NutriBarley" to listOf(20, 20, 60, 30),
        "Mixed Grain" to listOf(30, 30, 30, 80)
    )
    private val pigFoods = linkedMapOf(
        "Basic Slop" to listOf(60, 10, 10, 10),
        "Hearty Slop" to listOf(10, 60, 20, 20),
        "Rich Slop" to listOf(20, 20, 60, 30),
        "Gourmet Slop" to listOf(30, 30, 30, 80)
    )

    private val profiles = mapOf(
        "Gallina" to Profile(
            listOf(60,60,120,120,120,180,180,180,180,240,240,240,240,240,320),
            linkedMapOf(
                "Egg" to listOf(1,1,1,2,2,2,2,3,3,3,3,3,4,4,5),
                "Feather" to listOf(0,0,1,1,1,1,1,1,2,2,2,2,2,2,3)
            ), standardFoods
        ),
        "Vaca" to Profile(
            listOf(180,180,360,360,360,540,540,540,540,720,720,720,720,720,960),
            linkedMapOf(
                "Milk" to listOf(1,1,1,2,2,2,2,3,3,3,3,3,3,3,4),
                "Leather" to listOf(1,1,1,1,1,2,2,2,2,3,3,3,3,3,4)
            ), standardFoods
        ),
        "Oveja" to Profile(
            listOf(120,120,240,240,240,360,360,360,360,480,480,480,480,480,640),
            linkedMapOf(
                "Wool" to listOf(1,1,1,2,2,2,2,3,3,3,3,3,3,3,4),
                "Merino Wool" to listOf(1,1,1,1,1,2,2,2,2,3,3,3,3,3,4)
            ), standardFoods
        ),
        "Cerdo" to Profile(
            listOf(180,180,360,360,360,540,540,540,540,720,720,720,720,720,960),
            linkedMapOf("Truffle" to listOf(1,1,1,2,2,2,2,3,3,3,3,3,3,3,4)),
            pigFoods
        )
    )

    fun levels(animalName: String): List<Level> {
        val profile = profiles[animalName] ?: return emptyList()
        var cumulative = 0
        return profile.xp.mapIndexed { index, requiredXp ->
            cumulative += requiredXp
            val group = when (index + 1) {
                in 1..3 -> 0
                in 4..6 -> 1
                in 7..10 -> 2
                else -> 3
            }
            val favoriteName = profile.foodXp.maxByOrNull { it.value[group] }?.key.orEmpty()
            val foods = profile.foodXp.map { (name, xpPerPortion) ->
                val xp = xpPerPortion[group]
                FoodOption(
                    name = name,
                    xpPerPortion = xp,
                    portions = kotlin.math.round(requiredXp.toDouble() / xp * 10.0) / 10.0,
                    favorite = name == favoriteName
                )
            }
            val produce = profile.produce.mapNotNull { (name, quantities) ->
                quantities[index].takeIf { it > 0 }?.let { Produce(name, it.toDouble()) }
            }
            Level(index + 1, requiredXp, cumulative, produce, foods)
        }
    }
}
