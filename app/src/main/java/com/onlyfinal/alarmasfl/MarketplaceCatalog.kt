package com.onlyfinal.alarmasfl

import org.json.JSONArray
import org.json.JSONObject
import java.text.Normalizer
import java.util.Locale

enum class MarketCategory(val title: String) {
    CROP("Cultivo"),
    FRUIT("Fruta"),
    GREENHOUSE("Invernadero"),
    ANIMAL("Animal"),
    MATERIAL("Material"),
    OTHER("Otro"),
    NFT("NFTs"),
    UNCLASSIFIED("Sin clasificar")
}

data class MarketplaceItem(
    val key: String,
    val name: String,
    val collection: String,
    val floor: Double?,
    val bestOffer: Double?,
    val latest: Double?,
    val referencePrice: Double?,
    val category: MarketCategory,
    val imageUrl: String? = null
)

object MarketplaceCatalog {
    val categories = listOf(
        "Todos",
        MarketCategory.CROP.title,
        MarketCategory.FRUIT.title,
        MarketCategory.GREENHOUSE.title,
        MarketCategory.ANIMAL.title,
        MarketCategory.MATERIAL.title,
        MarketCategory.OTHER.title,
        MarketCategory.NFT.title,
        MarketCategory.UNCLASSIFIED.title
    )

    private fun normalizeName(value: String): String = Normalizer.normalize(
        value.lowercase(Locale.ROOT), Normalizer.Form.NFD
    ).replace(Regex("\\p{M}+"), "")
        .replace(Regex("[^a-z0-9]"), "")

    // This mapping contains only the 71 Resources the user classified.
    // No item is assigned by visual appearance or inferred from its name.
    private val resourceCategories: Map<String, MarketCategory> = buildMap {
        val crops = listOf(
            "Sunflower", "Potato", "Rhubarb", "Pumpkin", "Zucchini",
            "Carrot", "Yam", "Cabbage", "Broccoli", "Soybean",
            "Beetroot", "Pepper", "Cauliflower", "Parsnip", "Eggplant",
            "Corn", "Onion", "Radish", "Wheat", "Turnip", "Kale",
            "Artichoke", "Barley"
        )
        val fruits = listOf(
            "Tomato", "Lemon", "Blueberry", "Orange", "Apple",
            "Banana", "Celestine", "Lunara", "Duskberry"
        )
        val greenhouse = listOf("Grape", "Rice", "Olive")
        val animals = listOf(
            "Egg", "Feather", "Milk", "Leather", "Wool",
            "Merino Wool", "Pig Bristles", "Truffle"
        )
        val materials = listOf(
            "Wood", "Stone", "Iron", "Gold", "Crimstone", "Salt", "Obsidian"
        )
        val other = listOf(
            "Honey", "Goblin Emblem", "Sunflorian Emblem", "Bumpkin Emblem",
            "Nightshade Emblem", "Buffroot", "Chewed Bone", "Heart Leaf",
            "Frost Pebble", "Wild Grass", "Ribbon", "Dewberry", "Moonfur",
            "Capsule Bait", "Umbrella Bait", "Crimson Baitfish",
            "Green Beetle", "Blue Beetle", "Pink Beetle", "Amber Beetle",
            "CluckCoin"
        )
        crops.forEach { put(normalizeName(it), MarketCategory.CROP) }
        fruits.forEach { put(normalizeName(it), MarketCategory.FRUIT) }
        greenhouse.forEach { put(normalizeName(it), MarketCategory.GREENHOUSE) }
        animals.forEach { put(normalizeName(it), MarketCategory.ANIMAL) }
        materials.forEach { put(normalizeName(it), MarketCategory.MATERIAL) }
        other.forEach { put(normalizeName(it), MarketCategory.OTHER) }
    }

    // The collection prefix is the source of truth for Resources vs NFTs.
    // Names are used only to apply the user's explicit subcategory choices
    // within Resources.
    fun classify(collection: String, name: String): MarketCategory {
        val source = collection.trim().lowercase(Locale.ROOT)
        return if (source == "resources") {
            // Solo los objetos de Resources usan las subdivisiones que confirmó el usuario.
            // Un recurso nuevo sin clasificar permanece en "Sin clasificar".
            resourceCategories[normalizeName(name)] ?: MarketCategory.UNCLASSIFIED
        } else if (source.isNotBlank()) {
            // En el catálogo de Marketplace, todo lo que no pertenece a Resources
            // forma parte de NFTs; no se infieren subtipos por el nombre.
            MarketCategory.NFT
        } else {
            MarketCategory.UNCLASSIFIED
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
            result += MarketplaceItem(
                key = key.ifBlank { name },
                name = name,
                collection = collection,
                floor = item.numberOrNull("floor"),
                bestOffer = item.numberOrNull("bestOffer"),
                latest = item.numberOrNull("latest"),
                referencePrice = item.numberOrNull("referencePrice"),
                category = classify(collection, name),
                imageUrl = (item.optString("imageUrl").ifBlank { item.optString("image") }).trim()
                    .takeIf { it.startsWith("https://") || it.startsWith("http://") }
            )
        }
        return result.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))
    }

    // Offline fallback built from the official ID manifest packaged in the APK.
    // The 71 names/categories remain the user's confirmed classification.
    fun fromOfficialResources(context: android.content.Context): List<MarketplaceItem> {
        val root = try {
            JSONObject(context.assets.open("sfl_official_catalog.json").bufferedReader().use { it.readText() })
        } catch (_: Exception) {
            JSONObject()
        }
        val resources = root.optJSONObject("resourceCategories") ?: JSONObject()
        val result = mutableListOf<MarketplaceItem>()
        val keys = resources.keys()
        while (keys.hasNext()) {
            val name = keys.next()
            val info = resources.optJSONObject(name) ?: continue
            val id = info.optInt("inventoryId", -1)
            if (id <= 0) continue
            val categoryName = info.optString("category")
            val category = MarketCategory.values().firstOrNull { it.title == categoryName }
                ?: MarketCategory.UNCLASSIFIED
            result += MarketplaceItem(
                key = "resources-$id",
                name = name,
                collection = "resources",
                floor = null,
                bestOffer = null,
                latest = null,
                referencePrice = null,
                category = category
            )
        }
        return result.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))
    }

    // Legacy price-map fallback: in Plaza, every name outside Resources is an NFT
    // as explicitly confirmed by the user. Sequence keeps unknowns unclassified.
    fun fromLegacyPrices(prices: Map<String, Double>, unknownAsNft: Boolean = false): List<MarketplaceItem> =
        prices.map { (name, price) ->
            MarketplaceItem(
                name, name, "", price, null, null, price,
                resourceCategories[normalizeName(name)]
                    ?: if (unknownAsNft) MarketCategory.NFT else MarketCategory.UNCLASSIFIED
            )
        }.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))

    private fun JSONObject.numberOrNull(name: String): Double? {
        if (!has(name) || isNull(name)) return null
        val value = optDouble(name, Double.NaN)
        return value.takeIf { it.isFinite() }
    }
}
