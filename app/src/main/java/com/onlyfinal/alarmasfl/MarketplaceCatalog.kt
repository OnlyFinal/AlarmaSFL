package com.onlyfinal.alarmasfl

import org.json.JSONArray
import org.json.JSONObject
import java.text.Normalizer
import java.util.Locale

enum class MarketCategory(val title: String) {
    CROPS("Cultivos"),
    FRUITS("Frutas"),
    ANIMAL("Recursos animales"),
    MATERIALS("Materiales"),
    NFT("NFTs")
}

data class MarketplaceItem(
    val key: String,
    val name: String,
    val collection: String,
    val floor: Double?,
    val bestOffer: Double?,
    val latest: Double?,
    val referencePrice: Double?,
    val category: MarketCategory
)

object MarketplaceCatalog {
    val categories = listOf(
        "Todos",
        MarketCategory.CROPS.title,
        MarketCategory.FRUITS.title,
        MarketCategory.ANIMAL.title,
        MarketCategory.MATERIALS.title,
        MarketCategory.NFT.title
    )

    private fun normalize(value: String): String = Normalizer.normalize(
        value.lowercase(Locale.ROOT), Normalizer.Form.NFD
    ).replace(Regex("\\p{M}+"), "")
        .replace(Regex("[^a-z0-9 ]"), " ")
        .replace(Regex("\\s+"), " ")
        .trim()

    private val cropNames = setOf(
        "sunflower", "potato", "rhubarb", "pumpkin", "zucchini", "carrot",
        "yam", "cabbage", "broccoli", "soybean", "beetroot", "pepper",
        "cauliflower", "parsnip", "eggplant", "corn", "onion", "radish",
        "wheat", "turnip", "kale", "artichoke", "barley", "tomato", "rice", "buffroot"
    )

    private val fruitNames = setOf(
        "apple", "blueberry", "orange", "banana", "grape", "lemon", "olive",
        "duskberry", "lunara", "celestine", "dewberry"
    )

    private val animalNames = setOf(
        "egg", "feather", "honey", "milk", "leather", "wool", "merino wool",
        "pig bristles", "chewed bone", "moonfur", "green beetle", "blue beetle", "pink beetle", "amber beetle"
    )

    private val fishingAndFlowerWords = listOf(
        "fish", "jellyfish", "shark", "dolphin",
        "flower", "pansy", "cosmos", "carnation", "petal", "frostbloom",
        "primula", "daffodil", "lotus", "edelweiss", "gladiolus", "lavender"
    )

    private val decorativeWords = listOf(
        "statue", "tombstone", "fountain", "scarecrow", "decoration",
        "decorative", "ornament", "trophy", "portrait", "painting"
    )

    fun classify(name: String, collection: String): MarketCategory? {
        val itemName = normalize(name)
        val sourceCollection = normalize(collection)

        // Power ups is the combined NFT catalogue. Do not split animal-themed
        // NFTs into a Pets category: they remain NFTs, exactly as requested.
        if (sourceCollection in setOf("collectibles", "wearables", "utility")) {
            return MarketCategory.NFT
        }

        if (fishingAndFlowerWords.any { itemName.contains(it) }) return null
        if (decorativeWords.any { itemName.contains(it) }) return null

        val plainName = itemName.removeSuffix(" seed").removeSuffix(" plant")
        return when {
            plainName in cropNames || itemName.endsWith(" seed") -> MarketCategory.CROPS
            plainName in fruitNames -> MarketCategory.FRUITS
            itemName in animalNames || animalNames.any { itemName.endsWith(" $it") } -> MarketCategory.ANIMAL
            else -> MarketCategory.MATERIALS
        }
    }

    fun read(json: String): List<MarketplaceItem> {
        val array = try { JSONArray(json) } catch (_: Exception) { JSONArray() }
        val result = mutableListOf<MarketplaceItem>()
        for (index in 0 until array.length()) {
            val item = array.optJSONObject(index) ?: continue
            val key = item.optString("key").trim()
            val name = item.optString("name").trim().ifBlank { key }
            val collection = item.optString("collection").trim()
            val category = classify(name, collection) ?: continue
            result += MarketplaceItem(
                key = key.ifBlank { name },
                name = name,
                collection = collection,
                floor = item.numberOrNull("floor"),
                bestOffer = item.numberOrNull("bestOffer"),
                latest = item.numberOrNull("latest"),
                referencePrice = item.numberOrNull("referencePrice"),
                category = category
            )
        }
        return result.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))
    }

    fun fromLegacyPrices(prices: Map<String, Double>): List<MarketplaceItem> =
        prices.mapNotNull { (name, price) ->
            val category = classify(name, "resources") ?: return@mapNotNull null
            MarketplaceItem(name, name, "resources", price, null, null, price, category)
        }.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))

    private fun JSONObject.numberOrNull(name: String): Double? {
        if (!has(name) || isNull(name)) return null
        val value = optDouble(name, Double.NaN)
        return value.takeIf { it.isFinite() }
    }
}
