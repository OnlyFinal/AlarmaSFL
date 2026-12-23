package com.onlyfinal.alarmasfl

import android.content.Context
import android.app.AlertDialog
import android.widget.ScrollView
import android.widget.TextView

/** Animal progression and feed data transcribed from the user's supplied reference. */
object AnimalProfitability {
    data class Stage(val range:String,val xp:Int,val cumulativeXp:Int,val favorite:String,val favoriteCost:Double,val output:String,val outputValue:Double,val alternative:String?=null,val alternativeCost:Double?=null)
    data class Animal(val name:String,val building:String,val unlockLevel:Int,val purchaseCoins:Int,val ration:Int,val feedCost:Double,val outputValue:Double,val outputItems:String,val loopXp:Int,val loopOutput:String,val stages:List<Stage>) {
        val net:Double get() = outputValue-feedCost
    }
    private fun f(v:Double)=String.format(java.util.Locale.US,"%.6f",v).trimEnd('0').trimEnd('.')

    val standardXp = linkedMapOf(
        "Kernel Blend" to listOf(60,10,10,10),
        "Hay" to listOf(10,60,20,20),
        "NutriBarley" to listOf(20,20,60,30),
        "Mixed Grain" to listOf(30,30,30,80),
        "Omnifeed" to listOf(60,60,60,80)
    )
    val standardCosts = linkedMapOf(
        "Kernel Blend" to listOf(0.015,0.074,0.044),
        "Hay" to listOf(0.016,0.078,0.047),
        "NutriBarley" to listOf(0.020,0.101,0.061),
        "Mixed Grain" to listOf(0.050,0.252,0.151),
        "Omnifeed" to listOf(0.118,0.589,0.354)
    )
    val pigXp = linkedMapOf(
        "Basic Slop" to listOf(60,10,10,10),
        "Hearty Slop" to listOf(10,60,20,20),
        "Rich Slop" to listOf(20,20,60,30),
        "Gourmet Slop" to listOf(30,30,30,80)
    )
    val pigCosts = linkedMapOf(
        "Basic Slop · Soybean ×9" to 0.023,
        "Hearty Slop · Lemon ×4" to 0.036,
        "Rich Slop · Clownfish ×1" to 0.0074,
        "Gourmet Slop · Moray Eel ×1" to 0.0043
    )

    val animals = listOf(
        Animal("Gallina","Hen House",6,50,1,1.237,1.270,"Egg ×5 + Feather ×3",320,"Egg ×5 + Feather ×3",listOf(
            Stage("0→3",240,240,"Kernel Blend · 60 XP",0.059,"Egg ×1; en nivel 2 añade Feather ×1",0.059),
            Stage("3→6",420,660,"Hay · 60 XP",0.109,"Egg ×2 + Feather ×1",0.167),
            Stage("6→10",780,1440,"NutriBarley · 60 XP",0.262,"Egg ×2–3 + Feather ×1–2",0.430),
            Stage("10→15",1280,2720,"Mixed Grain · 80 XP",0.807,"Egg ×3–5 + Feather ×2–3",1.237)
        )),
        Animal("Vaca","Barn",14,100,5,18.553,4.487,"Milk ×4 + Leather ×4",960,"Milk ×4 + Leather ×4",listOf(
            Stage("0→3",720,720,"Kernel Blend · 60 XP",0.885,"Milk ×1 + Leather ×1",0.885),
            Stage("3→6",1260,1980,"Hay · 60 XP",1.628,"Milk ×2 + Leather ×2",2.512),
            Stage("6→10",2340,4320,"NutriBarley · 60 XP",3.937,"Milk ×3 + Leather ×3",6.449),
            Stage("10→15",3840,8160,"Mixed Grain · 80 XP",12.104,"Milk ×4 + Leather ×4",18.553)
        )),
        Animal("Oveja","Barn",18,120,3,7.421,1.689,"Wool ×4 + Merino Wool ×4",640,"Wool ×4 + Merino Wool ×4",listOf(
            Stage("0→3",480,480,"Kernel Blend · 60 XP",0.354,"Wool ×1 + Merino Wool ×1",0.354),
            Stage("3→6",840,1320,"Hay · 60 XP",0.651,"Wool ×2 + Merino Wool ×1",1.005),
            Stage("6→10",1560,2880,"NutriBarley · 60 XP",1.575,"Wool ×3 + Merino Wool ×3",2.580),
            Stage("10→15",2560,5440,"Mixed Grain · 80 XP",4.841,"Wool ×4 + Merino Wool ×4",7.421)
        )),
        Animal("Cerdo","Pigpen",30,100,1,0.779,1.823,"Truffle ×4",960,"Truffle ×4",listOf(
            Stage("0→3",720,720,"Basic Slop · 60 XP",0.279,"Truffle ×1",0.103,"Gourmet Slop · 30 XP · Moray Eel",0.103),
            Stage("3→6",1260,1980,"Hearty Slop · 60 XP",0.760,"Truffle ×2",0.284,"Gourmet Slop · 30 XP · Moray Eel",0.284),
            Stage("6→10",2340,4320,"Rich Slop · 60 XP",0.289,"Truffle ×3",0.572),
            Stage("10→15",3840,8160,"Gourmet Slop · 80 XP",0.206,"Truffle ×4",0.779)
        ))
    )

    data class Building(val name:String,val capacity:Int,val cost:Double,val buildHours:Int=0,val note:String="")
    val buildings=listOf(
        Building("Hen House · construir",10,2.035,2),Building("Hen House · nivel 2",15,32.115),Building("Hen House · nivel 3",20,151.162,note="Chicken Coop añade 5 plazas por nivel."),
        Building("Barn · construir",10,5.254,2),Building("Barn · nivel 2",15,64.201),Building("Barn · nivel 3",20,299.159,note="Barn Blueprint añade 5 plazas por nivel."),
        Building("Pigpen · construir",3,5.254,2),Building("Pigpen · nivel 2",6,28.789),Building("Pigpen · nivel 3",9,133.163)
    )

    fun comparisonReport()=buildString {
        append("ANIMALES · REFERENCIA DEL USUARIO\nCiclo base de sueño: 24 h. Progresión 0→15 y bucle posterior. Valores de precio/coste de la referencia, no cotizaciones P2P en vivo.\n\n")
        animals.forEach { a ->
            append("=== ").append(a.name.uppercase()).append(" ===\n")
            append("Edificio: ").append(a.building).append(" · Bumpkin nivel ").append(a.unlockLevel).append(" · Compra ").append(a.purchaseCoins).append(" Coins · Ración ×").append(a.ration).append("\n")
            append("Comida total 0→15: ").append(f(a.feedCost)).append(" FLOWER · Producción: ").append(f(a.outputValue)).append(" FLOWER · ").append(a.outputItems).append("\n")
            append(if(a.net>=0) "Ganas " else "Pierdes ").append(f(kotlin.math.abs(a.net))).append(" FLOWER\n")
            append("Bucle nivel 15: ").append(a.loopXp).append(" XP · ").append(a.loopOutput).append("\n")
            a.stages.forEach { s ->
                append("Etapa ").append(s.range).append(": ").append(s.xp).append(" XP (acumulada ").append(s.cumulativeXp).append(") · favorita ").append(s.favorite).append(" · coste ").append(f(s.favoriteCost)).append(" FLOWER\n")
                if(s.alternative!=null) append("  Alternativa indicada: ").append(s.alternative).append(" · ").append(f(s.alternativeCost?:0.0)).append(" FLOWER\n")
            }
            append("\n")
        }
        append("XP POR NIVEL · GALLINA / VACA / OVEJA\nComida | 0–2 | 3–5 | 6–9 | 10–15\n")
        standardXp.forEach { (n,x)->append(n).append(" | ").append(x.joinToString(" | ")).append("\n") }
        append("\nCOSTE POR RACIÓN · GALLINA / VACA / OVEJA\n")
        standardCosts.forEach { (n,c)->append(n).append(" | ").append(c.joinToString(" | "){f(it)}).append(" FLOWER\n") }
        append("\nXP POR NIVEL · CERDO\n")
        pigXp.forEach { (n,x)->append(n).append(" | ").append(x.joinToString(" | ")).append("\n") }
        append("\nCOSTES DE RECETAS DE CERDO\n")
        pigCosts.forEach { (n,c)->append(n).append(": ").append(f(c)).append(" FLOWER/ración\n") }
        append("Basic Slop: Soybean ×9 o Cabbage ×15, Potato ×150, Carrot ×25, Pumpkin ×60, Broccoli ×15, Zucchini ×60, Rhubarb ×100, Yam ×25 o Sunflower ×800.\n")
        append("Hearty Slop: Lemon ×4 o Parsnip ×5, Beetroot ×15, Cauliflower ×8, Blueberry ×4, Pepper ×15 o Tomato ×20.\n")
        append("Rich Slop: favorita Clownfish ×1; se admiten las alternativas enumeradas en la referencia.\n")
        append("Gourmet Slop: favorita Moray Eel ×1; se admiten las alternativas enumeradas en la referencia.\n")
        append("Omnifeed: gemas, no FLOWER. Referencia: 650 gemas = 6.49 USD. No se mezcla con precios P2P.\n")
        append("\nEDIFICIOS · COSTE TOTAL\n")
        buildings.forEach { b ->
            append(b.name).append(": aforo ").append(b.capacity).append(" · ").append(f(b.cost)).append(" FLOWER")
            if(b.buildHours>0) append(" · ").append(b.buildHours).append(" h")
            if(b.note.isNotBlank()) append(" · ").append(b.note)
            append("\n")
        }
        append("\nMEDICINA\nBarn Delight: Lemon ×5 + Honey ×3 · 0.403 FLOWER/ración · cura un animal enfermo.\n")
        append("\nLos costes de etapas y totales se conservan como los facilitaste. No se inventan bonificaciones ni se convierten gemas a FLOWER.")
    }

    fun showBestFoodDialog(context:Context) {
        val view=ScrollView(context).apply {
            setBackgroundColor(0xFF2D211D.toInt())
            addView(TextView(context).apply {
                text = comparisonReport()
                textSize = 15f
                setTextColor(0xFFFFEBD0.toInt())
                setLineSpacing(5f, 1.08f)
                setPadding(20, 18, 20, 22)
                setTextIsSelectable(true)
            })
        }
        AlertDialog.Builder(context)
            .setTitle("Animales · comida y rentabilidad")
            .setView(view)
            .setPositiveButton("Cerrar", null)
            .show()
    }
}
