package com.onlyfinal.alarmasfl

import android.content.Context
import kotlin.math.floor

/** Reference-driven 24-hour production calculations. Unknown values stay explicitly pending. */
object ProductionProfitability {
    data class Crop(val name:String,val group:String,val seconds:Int)
    data class Fruit(val name:String,val seedCost:Double,val seconds:Int,val harvests:Double,val minHarvests:Int,val maxHarvests:Int)
    data class Greenhouse(val name:String,val seconds:Int,val seedCost:Double,val oil:Double)
    data class Material(val name:String,val seconds:Int?,val multiplier:Double?,val nodeKey:String?,val tool:String,val coins:Int,val recipe:String,val stock:Int,val restock:Int,val recipeInputs:List<Pair<String,Double>>)

    val crops = listOf(
        Crop("Potato","B",300),Crop("Pumpkin","B",1800),Crop("Rhubarb","B",600),Crop("Sunflower","B",60),Crop("Zucchini","B",1800),
        Crop("Beetroot","M",14400),Crop("Broccoli","M",7200),Crop("Cabbage","M",7200),Crop("Carrot","M",3600),Crop("Cauliflower","M",28800),
        Crop("Pepper","M",14400),Crop("Soybean","M",10800),Crop("Yam","M",3600),Crop("Parsnip","M",43200),Crop("Saltwort","M",43200),
        Crop("Artichoke","A",129600),Crop("Barley","A",172800),Crop("Corn","A",72000),Crop("Crystal Leaf","A",86400),
        Crop("Eggplant","A",57600),Crop("Kale","A",129600),Crop("Onion","A",72000),Crop("Radish","A",86400),Crop("Turnip","A",86400),Crop("Wheat","A",86400)
    )
    private val cropSeedPrices = mapOf(
        "Sunflower" to .01, "Potato" to .10, "Rhubarb" to .15, "Pumpkin" to .20, "Zucchini" to .20,
        "Carrot" to .50, "Yam" to .50, "Cabbage" to 1.0, "Broccoli" to 1.0, "Soybean" to 1.5,
        "Beetroot" to 2.0, "Pepper" to 2.0, "Cauliflower" to 3.0, "Parsnip" to 5.0,
        "Eggplant" to 6.0, "Corn" to 7.0, "Onion" to 7.0, "Radish" to 7.0, "Wheat" to 5.0,
        "Turnip" to 5.0, "Kale" to 7.0, "Artichoke" to 7.0, "Barley" to 10.0,
        "Saltwort" to 10.0, "Crystal Leaf" to 10.0
    )
    fun cropSeedPrice(name:String):Double? = cropSeedPrices[name]
    val fruits = listOf(
        Fruit("Tomato",5.0,7200,4.0,3,5),Fruit("Lemon",15.0,14400,4.0,3,5),
        Fruit("Blueberry",30.0,21600,4.0,3,5),Fruit("Orange",50.0,28800,4.0,3,5),
        Fruit("Apple",70.0,43200,4.0,3,5),Fruit("Banana",70.0,43200,4.0,3,5),
        Fruit("Celestine",300.0,21600,4.0,4,4),Fruit("Lunara",750.0,43200,4.0,4,4),
        Fruit("Duskberry",1250.0,86400,4.0,4,4)
    )
    val greenhouse = listOf(
        Greenhouse("Grape",43200,160.0,3.0),
        Greenhouse("Rice",115200,240.0,4.0),
        Greenhouse("Olive",158400,320.0,6.0)
    )
    val materials = listOf(
        Material("Wood",7200,1.2,"trees","Axe",20,"Sin ingredientes",200,50,emptyList()),
        Material("Stone",14400,1.2,"stones","Pickaxe",20,"3 Wood",60,15,listOf("Wood" to 3.0)),
        Material("Iron",28800,1.2,"iron","Stone Pickaxe",20,"3 Wood + 5 Stone",20,5,listOf("Wood" to 3.0,"Stone" to 5.0)),
        Material("Gold",86400,1.2,"gold","Iron Pickaxe",80,"3 Wood + 5 Iron",5,1,listOf("Wood" to 3.0,"Iron" to 5.0)),
        Material("Crimstone",86400,1.4,"crimstones","Gold Pickaxe",100,"3 Wood + 3 Gold",5,0,listOf("Wood" to 3.0,"Gold" to 3.0)),
        Material("Sunstone",259200,1.0,"sunstones","Gold Pickaxe",100,"3 Wood + 3 Gold",5,0,listOf("Wood" to 3.0,"Gold" to 3.0)),
        Material("Oil",null,null,"oilReserves","Oil Drill",100,"20 Wood + 9 Iron + 10 Leather",5,0,listOf("Wood" to 20.0,"Iron" to 9.0,"Leather" to 10.0))
    )

    private fun fmt(value:Double):String =
        String.format(java.util.Locale.US, "%.6f", value).trimEnd('0').trimEnd('.').ifEmpty { "0" }

    fun report(context:Context, feeRate:Double?):String = buildString {
        append("PRODUCCIÓN · AUDITORÍA DE RENTABILIDAD\nHorizonte de cultivos: 24 h por parcela/maceta. Precios de venta P2P; comisión real cuando está disponible.\n\n")
        append("CULTIVOS · SEMILLAS OFICIALES Y CICLOS COMPLETOS\n")
        crops.forEach { c ->
            val cycles=floor(86400.0/c.seconds).toInt()
            val seed=cropSeedPrice(c.name)
            val price=marketPrice(context,c.name)
            val net=if(price!=null&&feeRate!=null)price*(1.0-feeRate) else null
            val units=cycles.toDouble()
            val sales=net?.times(units)
            val seedCost=seed?.times(cycles)
            val margin=if(sales!=null&&seedCost!=null)sales-seedCost else null
            append("• ").append(c.name).append(" · grupo ").append(c.group).append(" · ")
                .append(c.seconds).append(" s base · cosechas completas/24h: ").append(cycles)
                .append(" · producción base: ").append(fmt(units)).append(" unidades/24h\n")
            append("  Semilla oficial = ").append(seed?.let(::fmt) ?: "sin referencia").append(" FLOWER/ciclo · coste/24h = ")
                .append(seedCost?.let(::fmt) ?: "PENDIENTE").append(" FLOWER\n")
            append("  Floor/venta P2P = ").append(price?.let(::fmt) ?: "sin floor").append(" FLOWER · venta neta/24h = ")
                .append(sales?.let(::fmt) ?: "PENDIENTE").append(" FLOWER · margen = ")
                .append(margin?.let(::fmt) ?: "PENDIENTE").append(" FLOWER\n")
        }
        append("\nFRUIT PATCH · CICLO VITAL DEL ÁRBOL\n")
        fruits.forEach { f ->
            val price=marketPrice(context,f.name)
            val net=if(price!=null&&feeRate!=null)price*(1.0-feeRate) else null
            val produced=f.harvests
            val sales=net?.times(produced)
            val margin=if(sales!=null)sales-f.seedCost else null
            append("• ").append(f.name).append(" · tiempo entre cosechas: ").append(f.seconds/3600.0).append(" h · cosechas: ")
                .append(f.minHarvests).append("–").append(f.maxHarvests).append(" (esperado ").append(fmt(f.harvests)).append(") · ")
                .append("duración esperada: ").append(fmt(f.seconds*f.harvests/3600.0)).append(" h\n")
            append("  Rendimiento base: ").append(fmt(produced)).append(" frutos por árbol · P2P: ")
                .append(price?.let(::fmt) ?: "sin floor").append(" · venta neta esperada: ")
                .append(sales?.let(::fmt) ?: "PENDIENTE").append(" FLOWER · semilla: ").append(fmt(f.seedCost))
                .append(" FLOWER · margen antes de tala: ").append(margin?.let(::fmt) ?: "PENDIENTE").append(" FLOWER\n")
        }
        append("  NOTA: el margen no deduce Axe ni añade el Wood que se recibe al talar. Se muestra valor esperado; randomInt(3, 6) usa máximo exclusivo (3–5, media 4).\n")
        append("\nINVERNADERO · UNA MACETA (MÁXIMO 4)\n")
        greenhouse.forEach { g ->
            val cycles=floor(86400.0/g.seconds).toInt()
            val price=marketPrice(context,g.name)
            val oilPrice=marketPrice(context,"Oil")
            val net=if(price!=null&&feeRate!=null)price*(1.0-feeRate) else null
            val oilCost=oilPrice?.times(g.oil)
            val totalCost=oilCost?.plus(g.seedCost)
            val sales=net?.times(cycles.toDouble())
            val margin=if(sales!=null&&totalCost!=null)sales-totalCost*cycles else null
            append("• ").append(g.name).append(" · ").append(g.seconds/3600.0).append(" h · ").append(cycles)
                .append(" ciclos completos/24h · rendimiento base: ").append(cycles).append(" unidades/24h\n")
            append("  Semilla: ").append(fmt(g.seedCost)).append(" FLOWER/ciclo · Oil: ").append(fmt(g.oil))
                .append(" unidades/ciclo · precio Oil: ").append(oilPrice?.let(::fmt) ?: "sin floor")
                .append(" · coste total/ciclo: ").append(totalCost?.let(::fmt) ?: "PENDIENTE").append(" FLOWER\n")
            append("  Venta neta/24h: ").append(sales?.let(::fmt) ?: "PENDIENTE")
                .append(" FLOWER · margen 24h: ").append(margin?.let(::fmt) ?: "PENDIENTE").append(" FLOWER\n")
        }
        append("\nMATERIALES · PRODUCCIÓN Y COSTE EN 24H\n")
        materials.forEach { m ->
            append("• ").append(m.name).append('\n')
            if (m.seconds==null || m.multiplier==null || m.nodeKey==null) {
                append("  Ciclo/rendimiento o nodos: pendientes de estado validado. Herramienta: ").append(m.tool)
                    .append(" · ").append(m.coins).append(" Coins · receta: ").append(m.recipe).append('\n')
            } else {
                val farmJson=prefsFarm(context)
                val nodeStats=placedNodeStats(farmJson,m.nodeKey)
                val cycles=floor(86400.0/m.seconds).toInt()
                val amount=nodeStats?.let { cycles*it.second*m.multiplier }
                val price=marketPrice(context,m.name)
                val net=if(price!=null&&feeRate!=null)price*(1.0-feeRate)else null
                val toolUses=nodeStats?.let { cycles*it.first }
                val recipeCostParts=m.recipeInputs.mapNotNull { (resource,qty) -> marketPrice(context,resource)?.let { qty*it } }
                val recipeCost=if(m.recipeInputs.isEmpty())0.0 else if(recipeCostParts.size==m.recipeInputs.size)recipeCostParts.sum()else null
                val totalRecipeCost=if(toolUses!=null)recipeCost?.times(toolUses)else null
                val flowerProfit=if(net!=null&&amount!=null&&totalRecipeCost!=null)net*amount-totalRecipeCost else null
                append("  Ciclos = floor(86400 / ").append(m.seconds).append(") = ").append(cycles).append('\n')
                append("  Nodos colocados = ").append(nodeStats?.first?.toString() ?: "PENDIENTE")
                    .append(" · equivalentes base = ").append(nodeStats?.second?.let(::fmt) ?: "PENDIENTE").append('\n')
                append("  Producción esperada = ").append(amount?.let(::fmt) ?: "PENDIENTE").append(" unidades/24h\n")
                append("  P2P/unidad = ").append(price?.let(::fmt) ?: "sin floor").append(" FLOWER · neto = ")
                    .append(net?.let(::fmt) ?: "pendiente").append('\n')
                append("  Usos de herramienta = ").append(toolUses?.toString() ?: "PENDIENTE")
                    .append(" · stock tienda = ").append(m.stock).append(" · reposición diaria = +").append(m.restock).append('\n')
                append("  Coins por uso = ").append(m.coins).append(" · Coins/24h = ")
                    .append(toolUses?.let { (m.coins.toLong()*it).toString() } ?: "PENDIENTE").append('\n')
                append("  Receta/uso = ").append(m.recipe).append(" · coste receta/uso = ")
                    .append(recipeCost?.let(::fmt) ?: if(m.recipeInputs.isEmpty()) "0" else "faltan precios")
                    .append(" FLOWER · coste receta/24h = ").append(totalRecipeCost?.let(::fmt) ?: "PENDIENTE").append(" FLOWER\n")
                append("  Resultado tras receta (Coins aparte) = ").append(flowerProfit?.let(::fmt) ?: "PENDIENTE").append(" FLOWER/24h\n")
                if(toolUses!=null&&toolUses>m.stock+m.restock)append("  AVISO: usos requeridos superan stock + reposición diaria registrados.\n")
            }
        }
        append("\nFÓRMULAS\nCultivos: ciclos completos × unidades por cosecha × neto P2P − ciclos × semilla oficial FLOWER.\n")
        append("Frutas: cosechas esperadas × frutos por cosecha × neto P2P − semilla; margen antes de tala/Axe/Wood.\n")
        append("Invernadero: ciclos completos × rendimiento × neto P2P − semillas − Oil; el Oil requiere floor P2P.\n")
        append("Nodos: ciclos × equivalentes base × yield esperado; cada acción consume herramienta, receta FLOWER y Coins por separado.\n")
        append("\nLas cifras base excluyen fertilizantes, clima, ventanas temporales y drops aleatorios. No se mezclan Coins con FLOWER.\n")
    }

    private fun prefsFarm(context:Context):org.json.JSONObject? {
        val raw=context.getSharedPreferences(SflData.PREFS,Context.MODE_PRIVATE).getString("farm_profile_json",null) ?: return null
        return try {
            val root=org.json.JSONObject(raw)
            root.optJSONObject("farm") ?: root.optJSONObject("data")?.optJSONObject("farm") ?: root
        } catch (_:Exception) { null }
    }

    /** Returns placed node count and base-node equivalents (tier 1/2/3 = 1/4/16). */
    fun placedNodeStats(context:Context,key:String):Pair<Int,Double>? = placedNodeStats(prefsFarm(context),key)

    private fun placedNodeStats(farm:org.json.JSONObject?,key:String):Pair<Int,Double>? {
        val collection=farm?.optJSONObject(key) ?: return null
        var count=0
        var equivalents=0.0
        val keys=collection.keys()
        while(keys.hasNext()) {
            val node=collection.optJSONObject(keys.next()) ?: continue
            if(node.isNull("x") || node.isNull("y")) continue
            count++
            val name=node.optString("name","")
            val explicit=node.optDouble("multiplier",Double.NaN)
            val tier=node.optInt("tier",0)
            val multiplier=when {
                explicit.isFinite() && explicit>0 -> explicit
                name.contains("Sacred",true)||name.contains("Reinforced",true)||name.contains("Tempered",true)||name.contains("Prime",true)->16.0
                name.contains("Ancient",true)||name.contains("Fused",true)||name.contains("Refined",true)||name.contains("Pure",true)->4.0
                tier>=3->16.0
                tier==2->4.0
                else->1.0
            }
            equivalents+=multiplier
        }
        return count to equivalents
    }

    private fun marketPrice(context:Context,name:String):Double? {
        val prefs=context.getSharedPreferences(SflData.PREFS,Context.MODE_PRIVATE)
        val remote=MarketplaceCatalog.read(context,prefs.getString("marketplace_catalog","[]") ?: "[]",MarketplaceCatalog.tradeResourceNames(context))
        val candidates=MarketplaceCatalog.fromOfficialResources(context)+remote
        val aliases=if(name=="Wood") listOf("Wood","Madera") else listOf(name)
        val item = candidates.firstOrNull { candidate -> aliases.any { candidate.name.equals(it,true) } } ?: return null
        val isResource = item.collection.equals("resources", ignoreCase = true)
        if (!isResource) return item.latest?.takeIf { it > 0.0 }
        val metricActive = prefs.getString("p2p_reference_metric", "") ==
            "resource floor per unit / latest completed sale in FLOWER"
        if (!metricActive || prefs.getInt("p2p_floor_calculation_version", 0) != 2) return null
        return (prefs.getString(SflData.priceKey("p2p", item.name), null)
            ?: prefs.getString(SflData.priceKey("p2p", item.key), null))
            ?.toDoubleOrNull()?.takeIf { it > 0.0 }
    }
    private fun currentFee(context:Context):Double? {
        val raw=context.getSharedPreferences(SflData.PREFS,Context.MODE_PRIVATE).getString("farm_profile_json",null) ?: return null
        val response=try { org.json.JSONObject(raw) } catch (_:Exception) { return null }
        val farm=response.optJSONObject("farm") ?: response
        val island=farm.optJSONObject("island")?.optString("type")?.lowercase() ?: return null
        val base=when(island) { "basic"->1.0;"spring"->0.55;"desert"->0.25;"volcano","swamp","spooky","crystal","galaxy","marble"->0.15;else->return null }
        val vip=(farm.optJSONObject("vip")?.optLong("expiresAt") ?: 0L)>System.currentTimeMillis()
        return if(vip) base*0.5 else base
    }
}
