package com.onlyfinal.alarmasfl

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Movie
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.widget.ImageView
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.Locale
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit

/**
 * Resolves official Sunflower Land item IDs to the game's own image endpoints.
 * Images are hot-linked, downloaded only when a row/avatar is shown, resized
 * before being held in memory, and cached in the app cache directory.
 *
 * No game artwork is copied into the APK.
 */
object OfficialSflAssets {
    private const val CATALOG_FILE = "sfl_official_catalog.json"
    private const val NFT_IMAGE_FILE = "sfl_nft_image_paths.json"
    private const val NFT_ASSET_BASE = "https://raw.githubusercontent.com/sunflower-land/sunflower-land"
    private const val MAX_DOWNLOAD_BYTES = 768 * 1024
    private const val MAX_CACHE_BYTES = 8L * 1024L * 1024L
    private const val MISS_TTL_MS = 24L * 60L * 60L * 1000L

    @Volatile
    private var cachedCatalog: JSONObject? = null

    @Volatile
    private var cachedNftImagePaths: JSONObject? = null

    // Keep only two or three network decodes active at once on low-memory phones.
    private val imageExecutor = ThreadPoolExecutor(
        2, 3, 30L, TimeUnit.SECONDS, ArrayBlockingQueue(32),
        ThreadPoolExecutor.DiscardOldestPolicy()
    )

    private val slotNames = listOf(
        "background", "body", "hair", "shirt", "pants", "shoes", "tool",
        "hat", "necklace", "secondaryTool", "coat", "onesie", "suit",
        "wings", "dress", "beard", "aura", "eyes", "mouth"
    )

    private fun normalize(value: String): String = value
        .lowercase(Locale.ROOT)
        .replace("'", "")
        .replace("’", "")
        .replace(Regex("[^a-z0-9]"), "")

    /** Official, uncropped game artwork for crop icons. */
    fun cropImageUrl(name: String): String? {
        val slug = when (normalize(name)) {
            "crystalleaf" -> "crystal-leaf"
            "darkblueberry" -> "dark-blueberry"
            "redpepper" -> "red-pepper"
            else -> normalize(name)
        }.takeIf { it.isNotBlank() } ?: return null
        return "https://sunflower-land.com/game-assets/crops/$slug/crop.png"
    }

    /** Official animal artwork. Preserve the full image bounds when displaying it. */
    fun animalImageUrl(name: String): String? = when (normalize(name)) {
        "chicken", "hen", "gallina" ->
            "https://sunflower-land.com/game-assets/resources/animals/chicken.png"
        "cow", "vaca" ->
            "https://sunflower-land.com/game-assets/resources/animals/cow.png"
        "sheep", "oveja" ->
            "https://sunflower-land.com/game-assets/resources/animals/sheep.png"
        "pig", "cerdo" ->
            "https://sunflower-land.com/game-assets/animals/pigs/idle.webp"
        else -> null
    }

    private fun catalog(context: Context): JSONObject {
        cachedCatalog?.let { return it }
        synchronized(this) {
            cachedCatalog?.let { return it }
            val loaded = try {
                JSONObject(context.assets.open(CATALOG_FILE).bufferedReader().use { it.readText() })
            } catch (_: Exception) {
                JSONObject()
            }
            cachedCatalog = loaded
            return loaded
        }
    }

    private fun nftImageManifest(context: Context): JSONObject {
        cachedNftImagePaths?.let { return it }
        synchronized(this) {
            cachedNftImagePaths?.let { return it }
            val loaded = try {
                JSONObject(context.assets.open(NFT_IMAGE_FILE).bufferedReader().use { it.readText() })
            } catch (_: Exception) {
                JSONObject()
            }
            cachedNftImagePaths = loaded
            return loaded
        }
    }

    /**
     * Official image sources: item artwork from the game's asset repository,
     * ERC-1155 collectible sprites, and the actual marketplace wearable PNGs.
     */
    fun marketplaceImageUrl(context: Context, item: MarketplaceItem): String? {
        val source = item.collection.trim().lowercase(Locale.ROOT)
        val keyId = item.key.substringAfterLast('-').toIntOrNull()?.takeIf { it > 0 }
        val directImage = item.imageUrl?.takeIf {
            it.startsWith("https://") || it.startsWith("http://")
        }
        when (source) {
            "wearables" -> {
                val wearableMap = catalog(context).optJSONObject("bumpkinWearables") ?: JSONObject()
                val wearableId = keyId ?: findId(wearableMap, item.name)
                return directImage ?: wearableId?.let {
                    "https://sunflower-land.com/play/wearables/images/$it.png"
                }
            }
            "buds" -> return directImage ?: keyId?.let {
                "https://buds.sunflower-land.com/small-nfts/$it.webp"
            }
            "pets" -> return directImage ?: keyId?.let {
                "https://pets.sunflower-land.com/marketplace/${it}_animated.webp"
            }
            "economies" -> return directImage
            "collectibles" -> {
                val collectiblePaths = nftImageManifest(context).optJSONObject("collectiblePaths")
                    ?: JSONObject()
                val path = keyId?.let { collectiblePaths.optString(it.toString()).takeIf(String::isNotBlank) }
                if (!path.isNullOrBlank()) {
                    val sourceCommit = nftImageManifest(context).optString("source_commit")
                    if (sourceCommit.isNotBlank()) {
                        return "$NFT_ASSET_BASE/$sourceCommit/src/assets/$path"
                    }
                }
                return directImage ?: keyId?.let {
                    "https://sunflower-land.com/play/erc1155/images/$it.webp"
                }
            }
        }

        // Resources and any other ERC-1155 entries use the official token sprites.
        val inventory = catalog(context).optJSONObject("inventory") ?: JSONObject()
        val itemId = keyId ?: findId(inventory, item.name)
        return directImage ?: itemId?.let {
            "https://sunflower-land.com/play/erc1155/images/$it.webp"
        }
    }

    private fun findId(map: JSONObject, requestedName: String): Int? {
        val direct = map.optInt(requestedName, -1)
        if (direct > 0) return direct
        val wanted = normalize(requestedName)
        val keys = map.keys()
        while (keys.hasNext()) {
            val name = keys.next()
            if (normalize(name) == wanted) {
                val id = map.optInt(name, -1)
                if (id > 0) return id
            }
        }
        val alias = when (wanted) {
            "buffroot" -> "Ruffroot"
            "heartleaf" -> "Heart leaf"
            else -> null
        }
        return alias?.let { map.optInt(it, -1).takeIf { value -> value > 0 } }
    }

    /**
     * Builds the official composed Bumpkin URL from the 19 named equipment slots.
     * This mirrors the order used by Sunflower Land's tokenUriBuilder.
     */
    fun bumpkinImageUrl(context: Context, profile: JSONObject): String? {
        val parts = findBumpkinParts(profile) ?: return null
        val wearableMap = catalog(context).optJSONObject("bumpkinWearables") ?: return null
        val ids = IntArray(slotNames.size)
        var foundPart = false

        for ((index, slot) in slotNames.withIndex()) {
            val value = findProperty(parts, slot) ?: continue
            val id = when (value) {
                is Number -> value.toInt().takeIf { it > 0 }
                is String -> value.toIntOrNull()?.takeIf { it > 0 } ?: findId(wearableMap, value)
                else -> null
            }
            if (id != null) {
                ids[index] = id
                foundPart = true
            }
        }
        if (!foundPart) return null

        val lastNonZero = ids.indexOfLast { it != 0 }
        if (lastNonZero < 0) return null
        val tokenUri = ids.take(lastNonZero + 1).joinToString("_")
        return "https://animations.sunflower-land.com/bumpkin_image/0_v1_$tokenUri/100"
    }

    private fun findProperty(json: JSONObject, wanted: String): Any? {
        val keys = json.keys()
        while (keys.hasNext()) {
            val key = keys.next()
            if (normalize(key) == normalize(wanted)) {
                val value = json.opt(key)
                if (value != null && value != JSONObject.NULL) return value
            }
        }
        return null
    }

    private fun findBumpkinParts(value: Any?, depth: Int = 0): JSONObject? {
        if (depth > 12) return null
        when (value) {
            is JSONObject -> {
                val direct = value.optJSONObject("parts")
                if (direct != null && hasBumpkinSlot(direct)) return direct

                val keys = value.keys()
                while (keys.hasNext()) {
                    val found = findBumpkinParts(value.opt(keys.next()), depth + 1)
                    if (found != null) return found
                }
            }
            is JSONArray -> {
                for (index in 0 until value.length()) {
                    val found = findBumpkinParts(value.opt(index), depth + 1)
                    if (found != null) return found
                }
            }
        }
        return null
    }

    private fun hasBumpkinSlot(parts: JSONObject): Boolean =
        slotNames.any { findProperty(parts, it) != null }

    fun loadImage(
        context: Context,
        imageUrl: String?,
        target: ImageView,
        fallback: Drawable? = null,
        maxSidePx: Int = 72
    ) {
        if (imageUrl.isNullOrBlank()) {
            target.tag = null
            target.setImageDrawable(fallback)
            return
        }

        target.tag = imageUrl
        target.setImageDrawable(fallback)
        val safeContext = context.applicationContext
        val directory = File(safeContext.cacheDir, "sfl_official_images")
        val filename = sha256(imageUrl)
        val cached = File(directory, "$filename.img")
        val miss = File(directory, "$filename.miss")

        try {
            imageExecutor.execute {
                try {
                    if (cached.isFile && cached.length() > 0L) {
                    val bitmap = decodeSampled(cached, maxSidePx)
                    if (bitmap != null) displayIfCurrent(safeContext, target, imageUrl, bitmap)
                    else cached.delete()
                    return@execute
                }

                if (miss.isFile && System.currentTimeMillis() - miss.lastModified() < MISS_TTL_MS) {
                    return@execute
                }

                directory.mkdirs()
                var connection: HttpURLConnection? = null
                try {
                    connection = (URL(imageUrl).openConnection() as HttpURLConnection).apply {
                        connectTimeout = 7000
                        readTimeout = 9000
                        requestMethod = "GET"
                        setRequestProperty("Accept", "image/avif,image/webp,image/png,image/*")
                        setRequestProperty("User-Agent", "AlarmaSFL-Android/1.5")
                        setRequestProperty("Connection", "close")
                    }
                    val code = connection.responseCode
                    val contentType = connection.contentType.orEmpty().lowercase(Locale.ROOT)
                    if (code !in 200..299 || !contentType.startsWith("image/")) {
                        miss.createNewFile()
                        return@execute
                    }

                    val temporary = File(directory, "$filename.tmp")
                    var total = 0
                    connection.inputStream.use { input ->
                        FileOutputStream(temporary).use { output ->
                            val buffer = ByteArray(8192)
                            while (true) {
                                val read = input.read(buffer)
                                if (read < 0) break
                                total += read
                                if (total > MAX_DOWNLOAD_BYTES) {
                                    throw IllegalStateException("Imagen oficial demasiado grande para caché")
                                }
                                output.write(buffer, 0, read)
                            }
                        }
                    }

                    if (total > 0) {
                        if (!temporary.renameTo(cached)) {
                            temporary.copyTo(cached, overwrite = true)
                            temporary.delete()
                        }
                        trimCache(directory)
                        val bitmap = decodeSampled(cached, maxSidePx)
                        if (bitmap != null) displayIfCurrent(safeContext, target, imageUrl, bitmap)
                    } else {
                        temporary.delete()
                        miss.createNewFile()
                    }
                } finally {
                    connection?.disconnect()
                }
                } catch (_: Exception) {
                    try { miss.createNewFile() } catch (_: Exception) { }
                }
            }
        } catch (_: java.util.concurrent.RejectedExecutionException) {
            // The queue is deliberately bounded; a recycled list row will request it again.
        }
    }

    private fun displayIfCurrent(context: Context, target: ImageView, url: String, bitmap: Bitmap) {
        target.post {
            if (target.tag == url) {
                target.setImageDrawable(BitmapDrawable(context.resources, bitmap))
            }
        }
    }

    private fun decodeSampled(file: File, maxSide: Int): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.absolutePath, bounds)
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
            return decodeGifFirstFrame(file, maxSide)
        }

        var sample = 1
        while (bounds.outWidth / sample > maxSide * 2 || bounds.outHeight / sample > maxSide * 2) {
            sample *= 2
        }
        val options = BitmapFactory.Options().apply { inSampleSize = sample }
        return BitmapFactory.decodeFile(file.absolutePath, options)
            ?: decodeGifFirstFrame(file, maxSide)
    }

    // A number of official collectible sprites are GIFs. Android's BitmapFactory
    // does not decode every GIF, so render the first frame for the market icon.
    private fun decodeGifFirstFrame(file: File, maxSide: Int): Bitmap? {
        val movie = Movie.decodeFile(file.absolutePath) ?: return null
        val width = movie.width()
        val height = movie.height()
        if (width <= 0 || height <= 0) return null
        val scale = minOf(1f, (maxSide * 2f) / maxOf(width, height))
        val bitmap = Bitmap.createBitmap(
            maxOf(1, (width * scale).toInt()),
            maxOf(1, (height * scale).toInt()),
            Bitmap.Config.ARGB_8888
        )
        val canvas = Canvas(bitmap)
        canvas.scale(scale, scale)
        movie.setTime(0)
        movie.draw(canvas, 0f, 0f)
        return bitmap
    }

    private fun trimCache(directory: File) {
        val files = directory.listFiles()
            ?.filter { it.isFile && it.extension == "img" }
            ?.sortedBy { it.lastModified() }
            ?: return
        var total = files.sumOf { it.length() }
        for (file in files) {
            if (total <= MAX_CACHE_BYTES) break
            val size = file.length()
            if (file.delete()) total -= size
        }
    }

    private fun sha256(value: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(value.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }
}
