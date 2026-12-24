package com.onlyfinal.alarmasfl

import android.content.Context
import kotlin.math.floor

/** Reference-driven 24-hour production calculations. Unknown values stay explicitly pending. */
object ProductionProfitability {
    data class Crop(val name:String,val group:String,val seconds:Int)
    data class Fruit(val name:String)
    data class Greenhouse(val name:String,val seconds:Int?)
    data class Material(val name:String,val seconds:Int?,val multiplier:Double?,val nodes:Int?,val tool:String,val coins:Int,val recipe:String,val stock:Int,val restock:Int,val recipeInputs:List<Pair<String,Double>>)

    val crops = listOf(
        Crop("Potato","B",300),Crop("Pumpkin","B",1800),Crop("Rhubarb","B",600),Crop("Sunflower","B",60),Crop("Zucchini","B",1800),
        Crop("Beetroot","M",14400),Crop("Broccoli","M",7200),Crop("Cabbage","M",7200),Crop("Carrot","M",3600),Crop("Cauliflower","M",28800),
        Crop("Pepper","M",14400),Crop("Soybean","M",10800),Crop("Yam","M",3600),Crop("Parsnip","M",43200),Crop("Saltwort","M",43200),
        Crop("Artichoke","A",129600),Crop("Barley","A",172800),Crop("Corn","A",72000),Crop("Crystal Leaf","A",86400),
        Crop("Eggplant","A",57600),Crop("Kale","A",129600),Crop("Onion","A",72000),Crop("Radish","A",86400),Crop("Turnip","A",86400),Crop("Wheat","A",86400)
    )
    val fruits = listOf("Tomato","Lemon","Blueberry","Orange","Apple","Banana","Celestine","Lunara","Duskberry")
    val greenhouse = listOf(Greenhouse("Grape",null),Greenhouse("Rice",115200),Greenhouse("Olive",158400))
    val materials = listOf(
        Material("Wood",7200,1.2,19,"Axe",20,"Ninguno",200,50,emptyList()),
        Material("Stone",14400,2.2,17,"Pickaxe",20,"3 Wood",60,15,listOf("Wood" to 3.0)),
        Material("Iron",28800,0.5,10,"Stone Pickaxe",20,"3 Wood + 5 Stone",20,5,listOf("Wood" to 3.0,"Stone" to 5.0)),
        Material("Gold",86400,1.0,6,"Iron Pickaxe",80,"3 Wood + 5 Iron",5,1,listOf("Wood" to 3.0,"Iron" to 5.0)),
        Material("Crimstone",86400,1.0,2,"Gold Pickaxe",100,"3 Wood + 3 Gold",5,0,listOf("Wood" to 3.0,"Gold" to 3.0)),
        Material("Sunstone",null,null,null,"Gold Pickaxe",100,"3 Wood + 3 Gold",5,0,listOf("Wood" to 3.0,"Gold" to 3.0)),
        Material("Oil",null,null,null,"Oil Drill",100,"20 Wood + 9 Iron + 10 Leather",5,0,listOf("Wood" to 20.0,"Iron" to 9.0,"Leather" to 10.0))
    )

    private fun fmt(v:Double)=String.format(java.util.Locale.US,"%.6f",v).trimEnd('0').trimEnd('.')
    fun report(context:Context, feeRate:Double?):String = buildString {
        append("PRODUCCIÓN · AUDITORÍA DE RENTABILIDAD\nHorizonte: 24 horas; precios P2P y comisión real de la granja. Sin precios NPC.\n\n")
        append("CULTIVOS · GRUPO Y TIEMPO\n")
        crops.forEach { c ->
            val cycles=floor(86400.0/c.seconds).toInt()
            append("• ").append(c.name).append(" · grupo ").append(c.group).append(" · estación exacta pendiente · ")
                .append(c.seconds).append(" s · cosechas completas/24h: ").append(cycles)
                .append(" · rentabilidad PENDIENTE: falta coste de semilla y unidades reales por cosecha.\n")
        }
        append("\nFRUTAS · CICLO COMPLETO DE CADA SEMILLA\n")
        fruits.forEach { f ->
            append("• ").append(f).append(" · colectas por semilla, intervalo, fruto/colecta y coste de semilla: pendientes de la tabla exacta.")
                .append(" · tala final: +1 Wood por árbol y consume 1 Axe. La madera se suma al valor del ciclo completo.\n")
        }
        append("\nINVERNADERO\n")
        greenhouse.forEach { g ->
            append("• ").append(g.name).append(" · tiempo: ").append(g.seconds?.toString() ?: "pendiente")
                .append(" s · ciclos completos/24h: ").append(g.seconds?.let { floor(86400.0/it).toInt().toString() } ?: "—")
                .append(" · rentabilidad PENDIENTE: coste de semilla y unidades por ciclo.\n")
        }
        append("\nMATERIALES · PRODUCCIÓN Y COSTE EN 24H\n")
        materials.forEach { m ->
            append("• ").append(m.name).append('\n')
            if (m.seconds==null || m.multiplier==null || m.nodes==null) {
                append("  Tiempo, multiplicador y nodos: pendientes de dato validado. Herramienta: ").append(m.tool)
                    .append(" · ").append(m.coins).append(" Coins · receta: ").append(m.recipe).append('\n')
            } else {
                val cycles=floor(86400.0/m.seconds).toInt()
                val amount=cycles*m.nodes*m.multiplier
                val price=marketPrice(context,m.name)
                val net=if(price!=null && feeRate!=null) price*(1.0-feeRate) else null
                append("  Ciclos = floor(86400 / ").append(m.seconds).append(") = ").append(cycles).append('\n')
                append("  Producción = ").append(cycles).append(" × ").append(m.nodes).append(" nodos × ").append(fmt(m.multiplier))
                    .append(" = ").append(fmt(amount)).append(" unidades/24h\n")
                append("  P2P/unidad = ").append(price?.let(::fmt) ?: "sin dato").append(" FLOWER · neto = ")
                    .append(net?.let(::fmt) ?: "pendiente").append('\n')
                val toolUses=cycles*m.nodes
                val recipeCostParts=m.recipeInputs.mapNotNull { (resource,qty) -> marketPrice(context,resource)?.let { qty*it } }
                val recipeCost=if(m.recipeInputs.isEmpty()) 0.0 else if(recipeCostParts.size==m.recipeInputs.size) recipeCostParts.sum() else null
                val totalRecipeCost=recipeCost?.times(toolUses)
                val flowerProfit=if(net!=null&&totalRecipeCost!=null) net*amount-totalRecipeCost else null
                append("  Venta neta/24h = ").append(net?.let { fmt(it*amount)+" FLOWER" } ?: "PENDIENTE").append('\n')
                append("  Usos de herramienta = ").append(toolUses).append(" · stock tienda = ").append(m.stock)
                    .append(" · reposición diaria = +").append(m.restock).append('\n')
                append("  Coins por uso = ").append(m.coins).append(" · Coins/24h = ").append(m.coins.toLong()*toolUses).append('\n')
                append("  Receta/uso = ").append(m.recipe).append(" · coste receta/uso = ").append(recipeCost?.let(::fmt) ?: if(m.recipeInputs.isEmpty()) "0" else "faltan precios")
                    .append(" FLOWER · coste receta/24h = ").append(totalRecipeCost?.let(::fmt) ?: "PENDIENTE").append(" FLOWER\n")
                append("  Resultado tras receta (Coins aparte) = ").append(flowerProfit?.let(::fmt) ?: "PENDIENTE").append(" FLOWER/24h\n")
                if(toolUses>m.stock+m.restock) append("  AVISO: usos requeridos superan stock + reposición diaria registrados.\n")
            }
        }
        append("\nFÓRMULAS\nCultivos: ciclos completos × unidades/cosecha × precio neto − ciclos × coste de semilla.\n")
        append("Frutas: (colectas × fruto/colecta + 1 Wood final) × precio neto − semilla − coste de Axe/receta.\n")
        append("Invernadero: ciclos completos × unidades/ciclo × precio neto − ciclos × coste de semilla.\n")
        append("Materiales: unidades/24h × precio P2P neto − herramientas/recetas consumidas.\n")
        append("\nNo se inventan rendimientos, semillas, colectas ni tiempos ausentes: esos resultados quedan marcados como pendientes.\n")
    }

    private fun marketPrice(context:Context,name:String):Double? {
        val prefs=context.getSharedPreferences(SflData.PREFS,Context.MODE_PRIVATE)
        val remote=MarketplaceCatalog.read(context,prefs.getString("marketplace_catalog","[]") ?: "[]",MarketplaceCatalog.tradeResourceNames(context))
        val candidates=MarketplaceCatalog.fromOfficialResources(context)+remote
        val aliases=if(name=="Wood") listOf("Wood","Madera") else listOf(name)
        return candidates.firstOrNull { item -> aliases.any { item.name.equals(it,true) } }?.latest?.takeIf { it>0.0 }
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
