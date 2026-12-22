package com.onlyfinal.alarmasfl

import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale

enum class MarketCategory(val title: String) {
    RESOURCES("Recursos"),
    NFT("NFTs"),
    OTHER("Otros")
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
    val categories = listOf("Todos", MarketCategory.RESOURCES.title, MarketCategory.NFT.title, MarketCategory.OTHER.title)

    private fun normalizedCollection(collection: String): String =
        collection.trim().lowercase(Locale.ROOT)

    // Classification comes only from the marketplace section shown in the
    // user's screenshots/API collection prefix. Never infer by item name.
    fun classify(collection: String): MarketCategory = when (normalizedCollection(collection)) {
        "resources" -> MarketCategory.RESOURCES
        "collectibles", "wearables", "utility" -> MarketCategory.NFT
        else -> MarketCategory.OTHER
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
                category = classify(collection)
            )
        }
        return result.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))
    }

    // Sequence's legacy endpoint does not expose the collection/group used in
    // the screenshots, so keep those entries explicitly under "Otros".
    fun fromLegacyPrices(prices: Map<String, Double>): List<MarketplaceItem> =
        prices.map { (name, price) ->
            MarketplaceItem(name, name, "", price, null, null, price, MarketCategory.OTHER)
        }.sortedBy { it.name.lowercase(Locale.ROOT) }

    private fun JSONObject.numberOrNull(name: String): Double? {
        if (!has(name) || isNull(name)) return null
        val value = optDouble(name, Double.NaN)
        return value.takeIf { it.isFinite() }
    }
}
