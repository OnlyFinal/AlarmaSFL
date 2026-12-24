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
    val imageUrl: String? = null,
    val isSeasonal: Boolean = false
)

object MarketplaceCatalog {
    val categories = listOf(
        MarketCategory.CROP.title,
        MarketCategory.FRUIT.title,
        MarketCategory.GREENHOUSE.title,
        MarketCategory.ANIMAL.title,
        MarketCategory.MATERIAL.title,
        MarketCategory.OTHER.title,
        MarketCategory.NFT.title,
        MarketCategory.UNCLASSIFIED.title
    )

    @Volatile private var cachedOfficialCatalog: JSONObject? = null
    @Volatile private var cachedNftKeys: Set<String>? = null
    @Volatile private var cachedSeasonalKeys: Set<String>? = null
    @Volatile private var cachedNotForSaleKeys: Set<String>? = null
    @Volatile private var cachedNftManifest: JSONObject? = null
    @Volatile private var cachedResources: Set<String>? = null
    @Volatile private var cachedResourceItems: List<MarketplaceItem>? = null
    @Volatile private var cachedOfficialNftItems: List<MarketplaceItem>? = null
    @Volatile private var cachedRemoteJson: String? = null
    @Volatile private var cachedRemoteTradeResources: Set<String>? = null
    @Volatile private var cachedRemoteItems: List<MarketplaceItem>? = null

    private fun officialCatalog(context: android.content.Context): JSONObject {
        cachedOfficialCatalog?.let { return it }
        synchronized(this) {
            cachedOfficialCatalog?.let { return it }
            val loaded = try {
                JSONObject(context.assets.open("sfl_official_catalog.json").bufferedReader().use { it.readText() })
            } catch (_: Exception) {
                JSONObject()
            }
            cachedOfficialCatalog = loaded
            return loaded
        }
    }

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

    private fun resourceCategoryForName(name: String): MarketCategory? {
        val normalized = normalizeName(name)
        return resourceCategories[normalized]
            ?: if (normalized == "ruffroot") resourceCategories[normalizeName("Buffroot")] else null
    }

    fun tradeResourceNames(context: android.content.Context): Set<String> {
        cachedResources?.let { return it }
        val names = officialCatalog(context).optJSONArray("tradeResources") ?: JSONArray()
        val result = buildSet {
            for (index in 0 until names.length()) {
                val name = names.optString(index).trim()
                if (name.isNotBlank()) add(normalizeName(name))
            }
        }
        cachedResources = result
        return result
    }

    private fun nftManifest(context: android.content.Context): JSONObject {
        cachedNftManifest?.let { return it }
        synchronized(this) {
            cachedNftManifest?.let { return it }
            val loaded = try {
                JSONObject(context.assets.open("sfl_marketplace_nft_ids.json").bufferedReader().use { it.readText() })
            } catch (_: Exception) {
                JSONObject()
            }
            cachedNftManifest = loaded
            return loaded
        }
    }

    private fun nftItemKeys(context: android.content.Context): Set<String> {
        cachedNftKeys?.let { return it }
        val root = nftManifest(context)
        val result = mutableSetOf<String>()
        val collectibles = root.optJSONArray("collectibleIds") ?: JSONArray()
        val wearables = root.optJSONArray("wearableIds") ?: JSONArray()
        for (i in 0 until collectibles.length()) {
            val id = collectibles.optInt(i, -1)
            if (id > 0) result += "collectibles-$id"
        }
        for (i in 0 until wearables.length()) {
            val id = wearables.optInt(i, -1)
            if (id > 0) result += "wearables-$id"
        }
        cachedNftKeys = result
        return result
    }

    private fun seasonalItemKeys(context: android.content.Context): Set<String> {
        cachedSeasonalKeys?.let { return it }
        val root = nftManifest(context)
        val result = mutableSetOf<String>()
        val collectibles = root.optJSONArray("seasonalCollectibleIds") ?: JSONArray()
        val wearables = root.optJSONArray("seasonalWearableIds") ?: JSONArray()
        for (i in 0 until collectibles.length()) {
            val id = collectibles.optInt(i, -1)
            if (id > 0) result += "collectibles-$id"
        }
        for (i in 0 until wearables.length()) {
            val id = wearables.optInt(i, -1)
            if (id > 0) result += "wearables-$id"
        }
        cachedSeasonalKeys = result
        return result
    }

    private fun notForSaleItemKeys(context: android.content.Context): Set<String> {
        cachedNotForSaleKeys?.let { return it }
        val root = nftManifest(context)
        val result = mutableSetOf<String>()
        val collectibles = root.optJSONArray("notForSaleCollectibleIds") ?: JSONArray()
        val wearables = root.optJSONArray("notForSaleWearableIds") ?: JSONArray()
        for (i in 0 until collectibles.length()) {
            val id = collectibles.optInt(i, -1)
            if (id > 0) result += "collectibles-$id"
        }
        for (i in 0 until wearables.length()) {
            val id = wearables.optInt(i, -1)
            if (id > 0) result += "wearables-$id"
        }
        cachedNotForSaleKeys = result
        return result
    }

    // Sunflower Land's API uses the technical "collectibles" collection for both
    // Resources and collectible NFTs. The official TRADE_LIMITS registry separates
    // additional resources; only the 71 user-confirmed names receive subcategories.
    private fun classify(
        collection: String,
        itemId: String,
        name: String,
        tradeResources: Set<String>,
        nftKeys: Set<String>
    ): MarketCategory? {
        val source = collection.trim().lowercase(Locale.ROOT)
        val normalized = normalizeName(name)
        val resourceCategory = resourceCategoryForName(name)
        val isTradeResource = normalized in tradeResources
        return when {
            source == "resources" -> resourceCategory
            source == "collectibles" && resourceCategory != null -> resourceCategory
            source == "collectibles" && isTradeResource -> null
            source == "collectibles" && "collectibles-$itemId" in nftKeys -> MarketCategory.NFT
            source == "wearables" && "wearables-$itemId" in nftKeys -> MarketCategory.NFT
            else -> null
        }
    }

    fun read(
        context: android.content.Context,
        json: String,
        tradeResources: Set<String> = tradeResourceNames(context)
    ): List<MarketplaceItem> {
        if (json == cachedRemoteJson && tradeResources == cachedRemoteTradeResources) {
            cachedRemoteItems?.let { return it }
        }
        synchronized(this) {
            if (json == cachedRemoteJson && tradeResources == cachedRemoteTradeResources) {
                cachedRemoteItems?.let { return it }
            }
        }
        val nftKeys = nftItemKeys(context)
        val seasonalKeys = seasonalItemKeys(context)
        val notForSaleKeys = notForSaleItemKeys(context)
        val array = try { JSONArray(json) } catch (_: Exception) { JSONArray() }
        val result = linkedMapOf<String, MarketplaceItem>()
        for (index in 0 until array.length()) {
            val item = array.optJSONObject(index) ?: continue
            val originalKey = item.optString("key").trim()
            val name = item.optString("name").trim().ifBlank { originalKey }
            val sourceCollection = item.optString("collection").trim().lowercase(Locale.ROOT)
            val itemId = originalKey.substringAfterLast('-').takeIf { it.matches(Regex("[0-9]+")) }
                ?: item.optString("itemId").takeIf { it.matches(Regex("[0-9]+")) }
                ?: continue

            val category = classify(sourceCollection, itemId, name, tradeResources, nftKeys) ?: continue
            val isResource = sourceCollection == "resources" ||
                (sourceCollection == "collectibles" &&
                    (resourceCategoryForName(name) != null || normalizeName(name) in tradeResources))
            val collection = if (isResource) "resources" else sourceCollection
            val key = if (isResource) "resources-$itemId" else "$sourceCollection-$itemId"
            // Keep confirmed NFTs in the identity manifest, but omit items the user marked as non-saleable.
            if (key in notForSaleKeys) continue

            result[key] = MarketplaceItem(
                key = key,
                name = name,
                collection = collection,
                floor = item.numberOrNull("floor")?.takeIf { !isResource || item.optBoolean("floorVerified", false) },
                bestOffer = item.numberOrNull("bestOffer"),
                latest = item.numberOrNull("latest"),
                referencePrice = item.numberOrNull("referencePrice") ?: item.numberOrNull("latest"),
                category = category,
                imageUrl = (item.optString("imageUrl").ifBlank { item.optString("image") }).trim()
                    .takeIf { it.startsWith("https://") || it.startsWith("http://") },
                isSeasonal = key in seasonalKeys
            )
        }
        val sorted = result.values.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))
        cachedRemoteJson = json
        cachedRemoteTradeResources = tradeResources
        cachedRemoteItems = sorted
        return sorted
    }

    // Offline fallback built from the official ID manifest packaged in the APK.
    // The 71 names/categories remain the user's confirmed classification.
    fun fromOfficialResources(context: android.content.Context): List<MarketplaceItem> {
        cachedResourceItems?.let { return it }
        val root = officialCatalog(context)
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

        val sorted = result.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))
        cachedResourceItems = sorted
        return sorted
    }

    // Offline NFT catalogue: names and IDs come from the official catalogue
    // bundled in the APK, so D1/Worker availability never controls whether NFTs appear.
    fun fromOfficialNfts(context: android.content.Context): List<MarketplaceItem> {
        cachedOfficialNftItems?.let { return it }
        val root = officialCatalog(context)
        val inventory = root.optJSONObject("inventory") ?: JSONObject()
        val wearables = root.optJSONObject("bumpkinWearables") ?: JSONObject()
        val manifest = nftManifest(context)
        val seasonal = seasonalItemKeys(context)
        val notForSale = notForSaleItemKeys(context)
        val result = linkedMapOf<String, MarketplaceItem>()

        fun addItems(collection: String, ids: JSONArray, names: JSONObject) {
            for (index in 0 until ids.length()) {
                val id = ids.optInt(index, -1)
                if (id <= 0) continue
                val key = "$collection-$id"
                if (key in notForSale) continue
                var itemName: String? = null
                val iterator = names.keys()
                while (iterator.hasNext()) {
                    val candidate = iterator.next()
                    if (names.optInt(candidate, -1) == id) {
                        itemName = candidate
                        break
                    }
                }
                val name = itemName ?: continue
                result[key] = MarketplaceItem(
                    key = key,
                    name = name,
                    collection = collection,
                    floor = null,
                    bestOffer = null,
                    latest = null,
                    referencePrice = null,
                    category = MarketCategory.NFT,
                    isSeasonal = key in seasonal
                )
            }
        }

        addItems("collectibles", manifest.optJSONArray("collectibleIds") ?: JSONArray(), inventory)
        addItems("wearables", manifest.optJSONArray("wearableIds") ?: JSONArray(), wearables)
        val sorted = result.values.sortedBy { it.name.lowercase(Locale.ROOT) }
        cachedOfficialNftItems = sorted
        return sorted
    }

    // Legacy price-map fallback: in Plaza, every name outside Resources is an NFT
    // as explicitly confirmed by the user. Sequence keeps unknowns unclassified.
    fun fromLegacyPrices(
        prices: Map<String, Double>,
        unknownAsNft: Boolean = false,
        tradeResources: Set<String> = emptySet()
    ): List<MarketplaceItem> =
        prices.map { (name, price) ->
            val resourceCategory = resourceCategoryForName(name)
            val normalized = normalizeName(name)
            val category = resourceCategory
                ?: if (normalized in tradeResources) MarketCategory.UNCLASSIFIED
                else if (unknownAsNft) MarketCategory.NFT else MarketCategory.UNCLASSIFIED
            MarketplaceItem(name, name, "", price, null, null, price, category)
        }.sortedWith(compareBy<MarketplaceItem>({ it.category.ordinal }, { it.name.lowercase(Locale.ROOT) }))

    private fun JSONObject.numberOrNull(name: String): Double? {
        if (!has(name) || isNull(name)) return null
        val value = optDouble(name, Double.NaN)
        return value.takeIf { it.isFinite() }
    }
}
