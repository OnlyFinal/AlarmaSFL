/* AlarmaSFL animal simulator — reconstructed from the public reference HTML.
 * Data is descriptive reference data; dynamic prices and farm effects remain AlarmaSFL-owned.
 */
(function(){
 "use strict";
 const DATA={"source":"PrimerasCrypto /es/sunflower-land/animales/ HTML capturado 2026-12-24","counts":{"boosts":75,"foods":10,"buildings":3,"loveRows":15},"foods":[{"name":"Kernel Blend","image":"/sprites/items/kernel_blend.png","ingredients":["Corn ×1"],"meals":["Chicken ×1","Cow ×5","Sheep ×3"]},{"name":"Hay","image":"/sprites/items/hay.png","ingredients":["Wheat ×1"],"meals":["Chicken ×1","Cow ×5","Sheep ×3"]},{"name":"NutriBarley","image":"/sprites/items/nutribarley.png","ingredients":["Barley ×1"],"meals":["Chicken ×1","Cow ×5","Sheep ×3"]},{"name":"Mixed Grain","image":"/sprites/items/mixed_grain.png","ingredients":["Wheat ×1","Corn ×1","Barley ×1"],"meals":["Chicken ×1","Cow ×5","Sheep ×3"]},{"name":"Omnifeed","image":"/sprites/items/omnifeed.png","ingredients":["Gem ×1"],"meals":["Chicken ×1","Cow ×5","Sheep ×3"]},{"name":"Basic Slop","image":"/sprites/items/basic_slop.webp","ingredients":["Sunflower ×800","Potato ×150","Rhubarb ×100","Pumpkin ×60","Zucchini ×60","Carrot ×25","Yam ×25","Cabbage ×15","Broccoli ×15","Soybean ×9"],"meals":["Pig ×1"],"recipeMode":"choose-one","tier":1},{"name":"Hearty Slop","image":"/sprites/items/hearty_slop.webp","ingredients":["Beetroot ×15","Pepper ×15","Cauliflower ×8","Parsnip ×5","Tomato ×20","Lemon ×4","Blueberry ×4"],"meals":["Pig ×1"],"recipeMode":"choose-one","tier":2},{"name":"Rich Slop","image":"/sprites/items/rich_slop.webp","ingredients":["Eggplant ×6","Wheat ×6","Turnip ×6","Corn ×5","Onion ×5","Radish ×5","Kale ×4","Artichoke ×4","Barley ×3","Orange ×3","Apple ×2","Banana ×2","Anchovy ×1","Butterflyfish ×1","Blowfish ×1","Clownfish ×1","Sea Bass ×1","Sea Horse ×1","Horse Mackerel ×1","Halibut ×1","Squid ×1","Porgy ×1","Muskellunge ×1","Wild Mushroom ×1","Isopod ×1","Barnacle ×1"],"meals":["Pig ×1"],"recipeMode":"choose-one","tier":3},{"name":"Gourmet Slop","image":"/sprites/items/gourmet_slop.webp","ingredients":["Rice ×1","Olive ×1","Grape ×1","Celestine ×1","Lunara ×1","Duskberry ×1","Red Snapper ×1","Moray Eel ×1","Olive Flounder ×1","Napoleanfish ×1","Surgeonfish ×1","Angelfish ×1","Zebra Turkeyfish ×1","Ray ×1","Hammerhead shark ×1","Barred Knifejaw ×1","Walleye ×1","Rock Blackfish ×1","Tilapia ×1","Tuna ×1","Mahi Mahi ×1","Blue Marlin ×1","Oarfish ×1","Football fish ×1","Sunfish ×1","Coelacanth ×1","Parrotfish ×1","Whale Shark ×1","Saw Shark ×1","White Shark ×1","Cobia ×1","Trout ×1","Weakfish ×1","Magic Mushroom ×1","Blue Crab ×1","Lobster ×1","Hermit Crab ×1","Shrimp ×1","Mussel ×1","Oyster ×1","Anemone ×1","Sea Slug ×1","Sea Snail ×1","Garden Eel ×1","Sea Grapes ×1","Octopus ×1","Sea Urchin ×1","Horseshoe Crab ×1"],"meals":["Pig ×1"],"recipeMode":"choose-one","tier":4},{"name":"Barn Delight","image":"/sprites/items/barn_delight.png","ingredients":["Lemon ×5","Honey ×3"],"meals":["Por ración"]}],"buildings":[{"name":"Hen House","intro":"Se desbloquea en nivel 6","levels":[{"label":"Construir · Tarda 2h","capacity":"10 animales","resources":[{"name":"Coins","amount":100},{"name":"Wood","amount":30},{"name":"Iron","amount":5},{"name":"Gold","amount":5}]},{"label":"Mejorar a nivel 2","capacity":"15 animales","resources":[{"name":"Coins","amount":7500},{"name":"Wood","amount":500},{"name":"Iron","amount":50},{"name":"Gold","amount":40},{"name":"Crimstone","amount":10}]},{"label":"Mejorar a nivel 3","capacity":"20 animales","resources":[{"name":"Coins","amount":50000},{"name":"Wood","amount":2500},{"name":"Iron","amount":150},{"name":"Gold","amount":100},{"name":"Crimstone","amount":50},{"name":"Oil","amount":100}]}]},{"name":"Barn","intro":"Se desbloquea en nivel 30","levels":[{"label":"Construir · Tarda 2h","capacity":"10 animales","resources":[{"name":"Coins","amount":200},{"name":"Wood","amount":150},{"name":"Iron","amount":10},{"name":"Gold","amount":10}]},{"label":"Mejorar a nivel 2","capacity":"15 animales","resources":[{"name":"Coins","amount":10000},{"name":"Wood","amount":1000},{"name":"Iron","amount":100},{"name":"Gold","amount":75},{"name":"Crimstone","amount":30}]},{"label":"Mejorar a nivel 3","capacity":"20 animales","resources":[{"name":"Coins","amount":75000},{"name":"Wood","amount":5000},{"name":"Iron","amount":300},{"name":"Gold","amount":200},{"name":"Crimstone","amount":125},{"name":"Oil","amount":250}]}]},{"name":"Pigpen","intro":"Se desbloquea en nivel 30","levels":[{"label":"Construir · Tarda 2h","capacity":"3 animales","resources":[{"name":"Coins","amount":200},{"name":"Wood","amount":150},{"name":"Iron","amount":10},{"name":"Gold","amount":10},{"name":"Mud","amount":10}]},{"label":"Mejorar a nivel 2","capacity":"6 animales","resources":[{"name":"Coins","amount":5000},{"name":"Wood","amount":450},{"name":"Iron","amount":45},{"name":"Gold","amount":35},{"name":"Crimstone","amount":12},{"name":"Mud","amount":25}]},{"label":"Mejorar a nivel 3","capacity":"9 animales","resources":[{"name":"Coins","amount":37500},{"name":"Wood","amount":2250},{"name":"Iron","amount":135},{"name":"Gold","amount":90},{"name":"Crimstone","amount":50},{"name":"Oil","amount":100},{"name":"Mud","amount":100}]}]}],"loveRows":[{"level":1,"chances":["Petting Hand 100%"],"xp":"25 XP 50 XP por noche","toys":["Doll","Cluck Doll","Lumber Doll"],"noToy":["Sin muñeco"]},{"level":2,"chances":["Petting Hand 80%","Brush 20%"],"xp":"28 XP 56 XP por noche","toys":["Doll","Cluck Doll","Lumber Doll"],"noToy":["Sin muñeco"]},{"level":3,"chances":["Petting Hand 70%","Brush 30%"],"xp":"29.5 XP 59 XP por noche","toys":["Doll","Cluck Doll","Lumber Doll"],"noToy":["Sin muñeco"]},{"level":4,"chances":["Petting Hand 60%","Brush 30%","Music Box 10%"],"xp":"32 XP 64 XP por noche","toys":["Doll","Cluck Doll","Lumber Doll"],"noToy":["Sin muñeco"]},{"level":5,"chances":["Petting Hand 50%","Brush 40%","Music Box 10%"],"xp":"33.5 XP 67 XP por noche","toys":["Gilded Doll","Gilded Doll","Gilded Doll"],"noToy":["Sin muñeco"]},{"level":6,"chances":["Petting Hand 50%","Brush 30%","Music Box 20%"],"xp":"34.5 XP 69 XP por noche","toys":["Wooly Doll","Crude Doll","Lumber Doll"],"noToy":["Sin muñeco"]},{"level":7,"chances":["Petting Hand 40%","Brush 40%","Music Box 20%"],"xp":"36 XP 72 XP por noche","toys":["Wooly Doll","Crude Doll","Lumber Doll"],"noToy":["Sin muñeco"]},{"level":8,"chances":["Petting Hand 40%","Brush 30%","Music Box 30%"],"xp":"37 XP 74 XP por noche","toys":["Wooly Doll","Crude Doll","Lumber Doll"],"noToy":["Sin muñeco"]},{"level":9,"chances":["Petting Hand 30%","Brush 40%","Music Box 30%"],"xp":"38.5 XP 77 XP por noche","toys":["Wooly Doll","Crude Doll","Lumber Doll"],"noToy":["Sin muñeco"]},{"level":10,"chances":["Petting Hand 30%","Brush 30%","Music Box 40%"],"xp":"39.5 XP 79 XP por noche","toys":["Gilded Doll","Gilded Doll","Gilded Doll"],"noToy":["Sin muñeco"]},{"level":11,"chances":["Petting Hand 20%","Brush 40%","Music Box 40%"],"xp":"41 XP 82 XP por noche","toys":["Wooly Doll","Crude Doll","Moo Doll"],"noToy":["Sin muñeco"]},{"level":12,"chances":["Petting Hand 20%","Brush 30%","Music Box 50%"],"xp":"42 XP 84 XP por noche","toys":["Wooly Doll","Crude Doll","Moo Doll"],"noToy":["Sin muñeco"]},{"level":13,"chances":["Petting Hand 10%","Brush 40%","Music Box 50%"],"xp":"43.5 XP 87 XP por noche","toys":["Wooly Doll","Crude Doll","Moo Doll"],"noToy":["Sin muñeco"]},{"level":14,"chances":["Petting Hand 10%","Brush 30%","Music Box 60%"],"xp":"44.5 XP 89 XP por noche","toys":["Wooly Doll","Crude Doll","Moo Doll"],"noToy":["Sin muñeco"]},{"level":15,"chances":["Petting Hand 10%","Brush 20%","Music Box 70%"],"xp":"45.5 XP 91 XP por noche","toys":[],"noToy":["Ya no se despierta","Ya no se despierta","Ya no se despierta","Sin muñeco"]}],"boosts":[{"name":"Chicken Coop","kind":"Coleccionable","effect":"+1 huevo por recogida, y +5 de capacidad del gallinero por nivel del edificio","image":"/sprites/items/chicken_coop.png","scope":"yield","animals":["Chicken"],"tags":["Producción +1","Gallinas"]},{"name":"Rich Chicken","kind":"Coleccionable","effect":"+0,1 huevos por recogida","image":"/sprites/items/rich_chicken.png","scope":"yield","animals":["Chicken"],"tags":["Producción +0.1","Gallinas"]},{"name":"Undead Rooster","kind":"Coleccionable","effect":"+0,1 huevos por recogida","image":"/sprites/items/undead_rooster.png","scope":"yield","animals":["Chicken"],"tags":["Producción +0.1","Gallinas"]},{"name":"Ayam Cemani","kind":"Coleccionable","effect":"+0,2 huevos por recogida","image":"/sprites/items/ayam_cemani.png","scope":"yield","animals":["Chicken"],"tags":["Producción +0.2","Gallinas"]},{"name":"Squid Chicken","kind":"Coleccionable","effect":"+0,1 huevos por recogida","image":"/sprites/items/squid_chicken.webp","scope":"yield","animals":["Chicken"],"tags":["Producción +0.1","Gallinas"]},{"name":"Ascended Chicken","kind":"Coleccionable","effect":"+0,1 huevos por recogida","image":"/sprites/items/ascended_chicken.webp","scope":"yield","animals":["Chicken"],"tags":["Producción +0.1","Gallinas"]},{"name":"Bale","kind":"Coleccionable","effect":"+0,1 huevos por recogida. Con Bale Economy también cubre lana y leche","image":"/sprites/items/bale.png","scope":"yield","animals":["Chicken"],"tags":["Producción +0.1","Gallinas"]},{"name":"Chicken Suit","kind":"Ropa","effect":"+1 pluma por recogida","image":"/sprites/items/chicken_suit.webp","scope":"yield","animals":["Chicken"],"tags":["Producción +1","Gallinas"]},{"name":"Alien Chicken","kind":"Coleccionable","effect":"+0,1 plumas por recogida","image":"/sprites/items/alien_chicken.png","scope":"yield","animals":["Chicken"],"tags":["Producción +0.1","Gallinas"]},{"name":"Black Sheep Onesie","kind":"Ropa","effect":"+2 lanas por recogida","image":"/sprites/items/black_sheep_onesie.webp","scope":"yield","animals":["Sheep"],"tags":["Producción +2","Ovejas"]},{"name":"White Sheep Onesie","kind":"Ropa","effect":"+0,25 lanas por recogida","image":"/sprites/items/white_sheep_onesie.webp","scope":"yield","animals":["Sheep"],"tags":["Producción +0.25","Ovejas"]},{"name":"Astronaut Sheep","kind":"Coleccionable","effect":"+0,1 lanas por recogida","image":"/sprites/items/astronaut_sheep.webp","scope":"yield","animals":["Sheep"],"tags":["Producción +0.1","Ovejas"]},{"name":"Ascended Sheep","kind":"Coleccionable","effect":"+0,05 lanas por recogida","image":"/sprites/items/ascended_sheep.webp","scope":"yield","animals":["Sheep"],"tags":["Producción +0.05","Ovejas"]},{"name":"Merino Jumper","kind":"Ropa","effect":"+1 lana merina por recogida","image":"/sprites/items/merino_jumper.webp","scope":"yield","animals":["Sheep"],"tags":["Producción +1","Ovejas"]},{"name":"Toxic Tuft","kind":"Coleccionable","effect":"+0,1 lanas merinas por recogida","image":"/sprites/items/toxic_tuft.png","scope":"yield","animals":["Sheep"],"tags":["Producción +0.1","Ovejas"]},{"name":"Longhorn Cowfish","kind":"Coleccionable","effect":"+0,2 leches por recogida","image":"/sprites/items/longhorn_cowfish.png","scope":"yield","animals":["Cow"],"tags":["Producción +0.2","Vacas"]},{"name":"Spa Cow","kind":"Coleccionable","effect":"+0,1 leches por recogida","image":"/sprites/items/spa_cow.png","scope":"yield","animals":["Cow"],"tags":["Producción +0.1","Vacas"]},{"name":"Milk Apron","kind":"Ropa","effect":"+0,5 leches por recogida","image":"/sprites/items/milk_apron.png","scope":"yield","animals":["Cow"],"tags":["Producción +0.5","Vacas"]},{"name":"Cowbell Necklace","kind":"Ropa","effect":"+2 leches por recogida","image":"/sprites/items/cowbell_necklace.webp","scope":"yield","animals":["Cow"],"tags":["Producción +2","Vacas"]},{"name":"Moo-ver","kind":"Coleccionable","effect":"+0,25 cueros por recogida","image":"/sprites/items/moo_ver.webp","scope":"yield","animals":["Cow"],"tags":["Producción +0.25","Vacas"]},{"name":"Mootant","kind":"Coleccionable","effect":"+0,1 cueros por recogida","image":"/sprites/items/mootant.png","scope":"yield","animals":["Cow"],"tags":["Producción +0.1","Vacas"]},{"name":"Training Whistle","kind":"Ropa","effect":"+1 cuero por recogida","image":"/sprites/items/training_whistle.webp","scope":"yield","animals":["Cow"],"tags":["Producción +1","Vacas"]},{"name":"Cattlegrim","kind":"Ropa","effect":"+0,25 a cualquier recogida de animal","image":"/sprites/items/cattlegrim.png","scope":"yield","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Producción +0.25","Todos"]},{"name":"Barn Manager","kind":"Coleccionable","effect":"+0,1 a cualquier recogida de animal","image":"/sprites/items/barn_manager.webp","scope":"yield","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Producción +0.1","Todos"]},{"name":"Salt Lick","kind":"Comida","effect":"+5% en la recogida del animal al que se le dio","image":"/sprites/items/salt_lick.png","scope":"yield","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Producción ×1.05","Todos"]},{"name":"Abundant Harvest","kind":"Habilidad","effect":"+0,2 / +0,35 / +0,5 de huevo, lana y leche","image":"/sprites/items/abundant_harvest.png","scope":"yield","animals":["Chicken","Cow","Sheep"],"tags":["Producción +0.2 / +0.35 / +0.5","Gallinas","Vacas","Ovejas"]},{"name":"Fine Fibers","kind":"Habilidad","effect":"+0,1 / +0,15 / +0,2 de pluma, cuero y lana merina","image":"/sprites/items/fine_fibers.png","scope":"yield","animals":["Chicken","Cow","Sheep"],"tags":["Producción +0.1 / +0.15 / +0.2","Gallinas","Vacas","Ovejas"]},{"name":"Featherweight","kind":"Habilidad","effect":"+0,35 / +0,45 / +0,55 de pluma, y lo mismo de menos en cuero y lana merina","image":"/sprites/items/feather.png","scope":"yield","animals":["Chicken"],"tags":["Producción +0.35 / +0.45 / +0.55","Gallinas"]},{"name":"Merino Whisperer","kind":"Habilidad","effect":"+0,35 / +0,6 / +0,9 de lana merina, y 0,1 / 0,15 / 0,2 de menos en pluma y cuero","image":"/sprites/items/merino_wool.png","scope":"yield","animals":["Sheep"],"tags":["Producción +0.35 / +0.6 / +0.9","Ovejas"]},{"name":"Leathercraft Mastery","kind":"Habilidad","effect":"+0,35 / +0,6 / +0,8 de cuero, y 0,1 / 0,15 / 0,2 de menos en pluma y lana merina","image":"/sprites/items/leather.png","scope":"yield","animals":["Cow"],"tags":["Producción +0.35 / +0.6 / +0.8","Vacas"]},{"name":"Bale Economy","kind":"Habilidad","effect":"Bale también mejora la lana y la leche, no solo los huevos","image":"/sprites/items/bale_economy.png","scope":"yield","animals":["Sheep","Cow"],"tags":["Producción +0.1","Ovejas","Vacas"]},{"name":"Double Bale","kind":"Habilidad","effect":"Duplica, ×2,5 o triplica lo que esté dando Bale","image":"/sprites/items/double_bale.png","scope":"yield","animals":["Chicken","Cow","Sheep"],"tags":["Producción ×2 / ×2.5 / ×3","Gallinas","Vacas","Ovejas"]},{"name":"Truffle Yield","kind":"Habilidad","effect":"+10% / +20% / +30% de Trufas de los cerdos, después de los bonos fijos","image":"/sprites/items/truffle.webp","scope":"yield","animals":["Pig"],"tags":["Producción ×1.1 / ×1.2 / ×1.3","Cerdos"]},{"name":"Bristle Payout","kind":"Habilidad","effect":"+10% / +20% / +30% de Pig Bristles al entregar un cerdo","image":"/sprites/items/pig_bristles.webp","scope":"yield","animals":["Pig"],"tags":["Producción ×1.1 / ×1.2 / ×1.3","Cerdos"]},{"name":"Gold Egg","kind":"Coleccionable","effect":"Las gallinas comen gratis: cada comida las sube al siguiente nivel","image":"/sprites/items/gold_egg.png","scope":"feed","animals":["Chicken"],"tags":["Comida ×0","Gallinas"]},{"name":"Golden Cow","kind":"Coleccionable","effect":"Las vacas comen gratis: cada comida las sube al siguiente nivel","image":"/sprites/items/golden_cow.webp","scope":"feed","animals":["Cow"],"tags":["Comida ×0","Vacas"]},{"name":"Golden Sheep","kind":"Coleccionable","effect":"Las ovejas comen gratis: cada comida las sube al siguiente nivel","image":"/sprites/items/golden_sheep.webp","scope":"feed","animals":["Sheep"],"tags":["Comida ×0","Ovejas"]},{"name":"Fat Chicken","kind":"Coleccionable","effect":"-10% de comida para las gallinas","image":"/sprites/items/fat_chicken.png","scope":"feed","animals":["Chicken"],"tags":["Comida ×0.9","Gallinas"]},{"name":"Cluckulator","kind":"Coleccionable","effect":"-25% de comida para las gallinas","image":"/sprites/items/cluckulator.webp","scope":"feed","animals":["Chicken"],"tags":["Comida ×0.75","Gallinas"]},{"name":"Dr Cow","kind":"Coleccionable","effect":"-5% de comida para las vacas","image":"/sprites/items/dr_cow.png","scope":"feed","animals":["Cow"],"tags":["Comida ×0.95","Vacas"]},{"name":"Mermaid Sheep","kind":"Coleccionable","effect":"-5% de comida para las ovejas","image":"/sprites/items/mermaid_sheep.webp","scope":"feed","animals":["Sheep"],"tags":["Comida ×0.95","Ovejas"]},{"name":"Infernal Bullwhip","kind":"Ropa","effect":"-50% de comida para ovejas y vacas","image":"/sprites/items/hay.png","scope":"feed","animals":["Sheep","Cow"],"tags":["Comida ×0.5","Ovejas","Vacas"]},{"name":"Collie Shrine","kind":"Temporal","effect":"-5% de comida y -25% de sueño para ovejas y vacas, mientras dure","image":"/sprites/items/collie_shrine.webp","scope":"feed","animals":["Sheep","Cow"],"tags":["Comida ×0.95","Ovejas","Vacas"]},{"name":"Bantam Shrine","kind":"Temporal","effect":"-5% de comida y -25% de sueño para las gallinas, mientras dure","image":"/sprites/items/bantam_shrine.webp","scope":"feed","animals":["Chicken"],"tags":["Comida ×0.95","Gallinas"]},{"name":"Honey Treat","kind":"Comida","effect":"-25% de comida en el animal al que se le dio","image":"/sprites/items/honey_treat.png","scope":"feed","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Comida ×0.75","Todos"]},{"name":"Truffle Seasoning","kind":"Comida","effect":"La mitad del próximo sueño del animal que lo come","image":"/sprites/items/truffle_seasoning.webp","scope":"sleep","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Sueño ×0.5","Todos"]},{"name":"Vibraphone","kind":"Coleccionable","effect":"Salt Lick y Honey Treat duran 6 producciones en vez de 3","image":"/sprites/items/vibraphone.webp","scope":"other","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Otros ×2","Todos"]},{"name":"Efficient Feeding","kind":"Habilidad","effect":"-5% / -6% / -7,5% de comida para todos los animales","image":"/sprites/items/hay.png","scope":"feed","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Comida ×0.95 / ×0.94 / ×0.925","Todos"]},{"name":"Clucky Grazing","kind":"Habilidad","effect":"-25% / -35% / -50% de comida para las gallinas, y +50% / +55% / +65% para el resto","image":"/sprites/items/chicken.png","scope":"feed","animals":["Chicken"],"tags":["Comida ×0.75 / ×0.65 / ×0.5","Gallinas"]},{"name":"Sheepwise Diet","kind":"Habilidad","effect":"-25% / -35% / -50% de comida para las ovejas, y +50% / +55% / +65% para el resto","image":"/sprites/items/sheep.png","scope":"feed","animals":["Sheep"],"tags":["Comida ×0.75 / ×0.65 / ×0.5","Ovejas"]},{"name":"Cow-Smart Nutrition","kind":"Habilidad","effect":"-25% / -35% / -50% de comida para las vacas, y +50% / +55% / +65% para el resto","image":"/sprites/items/cow.png","scope":"feed","animals":["Cow"],"tags":["Comida ×0.75 / ×0.65 / ×0.5","Vacas"]},{"name":"Swill Savvy","kind":"Habilidad","effect":"-25% / -35% / -50% de Slop para los cerdos, y +50% / +55% / +65% de comida para el resto","image":"/sprites/items/pig.png","scope":"feed","animals":["Pig"],"tags":["Comida ×0.75 / ×0.65 / ×0.5","Cerdos"]},{"name":"Kale Mix","kind":"Habilidad","effect":"El Mixed Grain se hace con kale: 3, 2,5 o 2 unidades","image":"/sprites/items/kale_mix.png","scope":"feed","animals":["Chicken","Cow","Sheep"],"tags":["Comida 3 / 2.5 / 2","Gallinas","Vacas","Ovejas"]},{"name":"El Pollo Veloz","kind":"Coleccionable","effect":"2 horas menos de sueño en las gallinas","image":"/sprites/items/el_pollo_veloz.png","scope":"sleep","animals":["Chicken"],"tags":["Sueño -2h","Gallinas"]},{"name":"Speed Chicken","kind":"Coleccionable","effect":"-10% de sueño en las gallinas","image":"/sprites/items/speed_chicken.png","scope":"sleep","animals":["Chicken"],"tags":["Sueño ×0.9","Gallinas"]},{"name":"Janitor Chicken","kind":"Coleccionable","effect":"-5% de sueño en las gallinas","image":"/sprites/items/janitor_chicken.png","scope":"sleep","animals":["Chicken"],"tags":["Sueño ×0.95","Gallinas"]},{"name":"Flamingo Chicken","kind":"Coleccionable","effect":"-2,5% de sueño en las gallinas","image":"/sprites/items/flamingo_chicken.png","scope":"sleep","animals":["Chicken"],"tags":["Sueño ×0.975","Gallinas"]},{"name":"Dream Scarf","kind":"Ropa","effect":"-20% de sueño en las ovejas","image":"/sprites/items/dream_scarf.png","scope":"sleep","animals":["Sheep"],"tags":["Sueño ×0.8","Ovejas"]},{"name":"Farm Dog","kind":"Coleccionable","effect":"-25% de sueño en las ovejas","image":"/sprites/items/farm_dog.webp","scope":"sleep","animals":["Sheep"],"tags":["Sueño ×0.75","Ovejas"]},{"name":"Beetle Sheep","kind":"Coleccionable","effect":"-7.5% de sueño en las ovejas","image":"/sprites/items/beetle_sheep.webp","scope":"sleep","animals":["Sheep"],"tags":["Sueño ×0.925","Ovejas"]},{"name":"Mammoth","kind":"Coleccionable","effect":"-25% de sueño en las vacas","image":"/sprites/items/mammoth.png","scope":"sleep","animals":["Cow"],"tags":["Sueño ×0.75","Vacas"]},{"name":"Ascended Cow","kind":"Coleccionable","effect":"-2,5% de sueño en las vacas","image":"/sprites/items/ascended_cow.webp","scope":"sleep","animals":["Cow"],"tags":["Sueño ×0.975","Vacas"]},{"name":"Wrangler","kind":"Coleccionable","effect":"-10% de sueño para todos los animales","image":"/sprites/items/wrangler.webp","scope":"sleep","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Sueño ×0.9","Todos"]},{"name":"Restless Animals","kind":"Habilidad","effect":"-10% / -15% / -20% de sueño para todos los animales","image":"/sprites/items/restless_animals.png","scope":"sleep","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Sueño ×0.9 / ×0.85 / ×0.8","Todos"]},{"name":"Barnyard Rouse","kind":"Habilidad","effect":"Despierta a todos los animales de golpe, con 5 / 4 / 3,5 días de recarga","image":"/sprites/items/barnyard_rouse.png","scope":"sleep","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Sueño 5d / 4d / 3.5d","Todos"]},{"name":"Chonky Feed","kind":"Habilidad","effect":"×2 / ×2,5 / ×3 de XP por comida, a cambio de +50% / +75% / +100% de comida","image":"/sprites/items/chonky_feed.png","scope":"xp","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Experiencia ×2 / ×2.5 / ×3","Todos"]},{"name":"Heartwarming Instruments","kind":"Habilidad","effect":"+50% / +60% / +70% de XP de las herramientas de cariño","image":"/sprites/items/heartwarming_instruments.png","scope":"xp","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Experiencia +50% / +60% / +70%","Todos"]},{"name":"Pig Onesie","kind":"Ropa","effect":"+5% de XP de cada comida (no de los escarabajos)","image":"/sprites/items/pig_onesie.webp","scope":"xp","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Experiencia ×1.05","Todos"]},{"name":"Baby Cow","kind":"Coleccionable","effect":"+10 de XP cada vez que se mima a una vaca","image":"/sprites/items/baby_cow.png","scope":"xp","animals":["Cow"],"tags":["Experiencia +10","Vacas"]},{"name":"Spa Sheep","kind":"Coleccionable","effect":"+5 de XP cada vez que se mima a una oveja","image":"/sprites/items/spa_sheep.png","scope":"xp","animals":["Sheep"],"tags":["Experiencia +5","Ovejas"]},{"name":"Barn Blueprint","kind":"Coleccionable","effect":"+5 de capacidad del granero por nivel del edificio","image":"/sprites/items/barn_blueprint.webp","scope":"capacity","animals":["Cow","Sheep"],"tags":["Capacidad +5","Vacas","Ovejas"]},{"name":"Healthy Livestock","kind":"Habilidad","effect":"Reduce a la mitad la probabilidad de que un animal enferme, y limita el contagio","image":"/sprites/items/barn_delight.png","scope":"other","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Otros -50%","Todos"]},{"name":"Oracle Syringe","kind":"Ropa","effect":"Curar a un animal enfermo no cuesta nada de Barn Delight","image":"/sprites/items/oracle_syringe.png","scope":"other","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Otros 0","Todos"]},{"name":"Medic Apron","kind":"Ropa","effect":"La mitad de Barn Delight para curar a un animal enfermo","image":"/sprites/items/medic_apron.webp","scope":"other","animals":["Chicken","Cow","Sheep","Pig"],"tags":["Otros ×0.5","Todos"]},{"name":"Bountiful Bounties","kind":"Habilidad","effect":"+50% / +75% / +100% de monedas en las recompensas de animales","image":"/sprites/items/coins.png","scope":"other","animals":["Chicken","Cow","Sheep"],"tags":["Otros +50% / +75% / +100%","Gallinas","Vacas","Ovejas"]}],"beetles":[{"name":"Green Beetle","xp":100},{"name":"Blue Beetle","xp":200},{"name":"Pink Beetle","xp":400},{"name":"Amber Beetle","xp":800}],"feedXP":{"schema":"alarmasfl-animal-feed-xp-v1","source":"Sunflower Land game data · ANIMAL_FOOD_EXPERIENCE","animalTypes":{"Chicken":{"0":{"Hay":10,"Kernel Blend":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"1":{"Hay":10,"Kernel Blend":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"2":{"Hay":10,"Kernel Blend":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"3":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"4":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"5":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"6":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"7":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"8":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"9":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"10":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"11":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"12":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"13":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"14":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"15":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80}},"Cow":{"0":{"Kernel Blend":60,"Hay":10,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"1":{"Kernel Blend":60,"Hay":10,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"2":{"Kernel Blend":60,"Hay":10,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"3":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"4":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"5":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"6":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"7":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"8":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"9":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"10":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"11":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"12":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"13":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"14":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"15":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80}},"Sheep":{"0":{"Kernel Blend":60,"Hay":10,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"1":{"Kernel Blend":60,"Hay":10,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"2":{"Kernel Blend":60,"Hay":10,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"3":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"4":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"5":{"Kernel Blend":10,"Hay":60,"NutriBarley":20,"Mixed Grain":30,"Omnifeed":60},"6":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"7":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"8":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"9":{"Kernel Blend":10,"Hay":20,"NutriBarley":60,"Mixed Grain":30,"Omnifeed":60},"10":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"11":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"12":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"13":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"14":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80},"15":{"Kernel Blend":10,"Hay":20,"NutriBarley":30,"Mixed Grain":80,"Omnifeed":80}},"Pig":{"0":{"Basic Slop":60,"Hearty Slop":10,"Rich Slop":20,"Gourmet Slop":30},"1":{"Basic Slop":60,"Hearty Slop":10,"Rich Slop":20,"Gourmet Slop":30},"2":{"Basic Slop":60,"Hearty Slop":10,"Rich Slop":20,"Gourmet Slop":30},"3":{"Basic Slop":10,"Hearty Slop":60,"Rich Slop":20,"Gourmet Slop":30},"4":{"Basic Slop":10,"Hearty Slop":60,"Rich Slop":20,"Gourmet Slop":30},"5":{"Basic Slop":10,"Hearty Slop":60,"Rich Slop":20,"Gourmet Slop":30},"6":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":60,"Gourmet Slop":30},"7":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":60,"Gourmet Slop":30},"8":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":60,"Gourmet Slop":30},"9":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":60,"Gourmet Slop":30},"10":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":30,"Gourmet Slop":80},"11":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":30,"Gourmet Slop":80},"12":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":30,"Gourmet Slop":80},"13":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":30,"Gourmet Slop":80},"14":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":30,"Gourmet Slop":80},"15":{"Basic Slop":10,"Hearty Slop":20,"Rich Slop":30,"Gourmet Slop":80}}}}};
 const SCOPE_LABELS={yield:"Producción",feed:"Comida",sleep:"Sueño",xp:"XP",capacity:"Aforo",other:"Otros"};
 const ANIMAL_LABELS={Chicken:"Gallinas",Cow:"Vacas",Sheep:"Ovejas",Pig:"Cerdos"};
 const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const state={tab:"animals",animalSelection:"Gallina",scope:"all",animal:"all",kind:"all",query:""};
 const chip=(label,attr,value,selected)=>'<button type="button" class="animal-filter-chip'+(selected?" is-active":"")+'" data-'+attr+'="'+esc(value)+'" aria-pressed="'+selected+'">'+esc(label)+'</button>';
 const tab=(id,label)=>'<button type="button" role="tab" class="animal-sim-tab'+(state.tab===id?" is-active":"")+'" data-animal-tab="'+id+'" aria-selected="'+(state.tab===id)+'">'+label+'</button>';
 function feedXPResult(farm,animalType,level,food,mud){
  const animal=mud?{mud:{harvestsRemaining:1}}:{};
  const result=calculateAnimalFeedXP(farm,animal,animalType,level,food);
  const breakdown=result.boosts.map(boost=>'<span>'+esc(boost.name)+' ×'+boost.value+'</span>').join("");
  return '<div class="animal-feed-xp-result"><strong>'+result.amount.toLocaleString("es-ES")+' XP por comida</strong><div class="animal-chip-list"><span>Base: '+result.base.toLocaleString("es-ES")+' XP</span><span>Multiplicador: ×'+result.multiplier+'</span>'+(result.isBeetle?'<span>Escarabajo · unidad completa</span>':'')+breakdown+'</div>'+(result.base===0?'<p class="help">No hay XP registrada para esa combinación de animal, nivel y comida.</p>':'')+'</div>';
 }
 function feedXPPanel(farm){
  const types=[["Chicken","Gallina"],["Cow","Vaca"],["Sheep","Oveja"],["Pig","Cerdo"]];
  const type="Chicken",level=1;
  const foods=[...Object.keys(DATA.feedXP.animalTypes.Chicken["1"]),...DATA.beetles.map(item=>item.name)];
  return '<section class="animal-feed-xp"><h3>Calculadora de XP al alimentar</h3><p class="muted">XP según especie, nivel y alimento. Los escarabajos cuentan como comida y se consumen completos; Pig Onesie no les añade su 5%, pero Chonky Feed y Mud sí se aplican.</p><div class="animal-feed-xp-controls"><label>Animal<select data-feed-xp-animal>'+types.map(([value,label])=>'<option value="'+value+'"'+(value===type?' selected':'')+'>'+label+'</option>').join("")+'</select></label><label>Nivel<select data-feed-xp-level>'+Array.from({length:16},(_,i)=>'<option value="'+i+'"'+(i===level?' selected':'')+'>'+i+'</option>').join("")+'</select></label><label>Comida<select data-feed-xp-food>'+foods.map(value=>'<option value="'+esc(value)+'">'+esc(value)+'</option>').join("")+'</select></label><label class="animal-feed-xp-mud"><input type="checkbox" data-feed-xp-mud> Mud activo</label></div><div data-feed-xp-result>'+feedXPResult(farm,type,level,foods[0],false)+'</div></section>';
 }
 function foodsPanel(farm){
  const cards=DATA.foods.map(food=>{const chooseOne=food.recipeMode==="choose-one";return '<article class="animal-data-card"><header><strong>'+esc(food.name)+'</strong><span class="animal-kind">'+(food.name==="Barn Delight"?"Medicina":"Comida")+(chooseOne?" · Tier "+food.tier:"")+'</span></header><p><b>'+(chooseOne?"Ingredientes posibles · elige uno":"Ingredientes")+'</b></p><div class="animal-chip-list">'+food.ingredients.map(x=>'<span>'+esc(x)+'</span>').join("")+'</div>'+(chooseOne?'<p class="help">Para mezclar 1 Slop se elige un solo ingrediente de esta lista y se consume la cantidad indicada. No se consumen todos a la vez.</p>':"")+'<p><b>Raciones por animal</b></p><div class="animal-chip-list">'+food.meals.map(x=>'<span>'+esc(x)+'</span>').join("")+'</div></article>'}).join("");
  const beetles=DATA.beetles.map(b=>'<tr><td>'+esc(b.name)+'</td><td>'+b.xp+' XP</td><td>1 escarabajo completo</td></tr>').join("");
  return '<div class="animal-data-intro">Alimentos, ingredientes y raciones según la referencia. Los precios y costes se calculan por separado con datos P2P de AlarmaSFL.</div><div class="animal-data-grid">'+cards+'</div><h3>Escarabajos: también son alimento</h3><p class="muted">Se consumen por unidades completas, no por fracciones. Se incluyen como alternativa de alimentación para los cuatro animales.</p><div class="table-wrap"><table><thead><tr><th>Escarabajo</th><th>XP por unidad</th><th>Consumo</th></tr></thead><tbody>'+beetles+'</tbody></table></div>'+feedXPPanel(farm)+'<p class="help">Omnifeed usa Gem y Barn Delight es medicina para curar animales enfermos; no se tratan como si fueran comida P2P normal.</p>';
 }
 function buildingsPanel(){
  return '<div class="animal-data-intro">Costes oficiales por edificio y nivel. Coins se mantienen separados de FLOWER; los materiales faltantes se valorarán con cotizaciones P2P propias cuando se conecte el cálculo de construcción.</div><div class="animal-data-grid">'+DATA.buildings.map(b=>'<article class="animal-data-card"><header><strong>'+esc(b.name)+'</strong><span class="animal-kind">'+esc(b.intro)+'</span></header>'+b.levels.map((level,i)=>'<section class="animal-building-level"><div class="animal-level-heading"><b>'+esc(level.label)+'</b><span>'+esc(level.capacity)+'</span></div><div class="animal-chip-list">'+level.resources.map(r=>'<span>'+esc(r.name)+' ×'+r.amount.toLocaleString("es-ES")+'</span>').join("")+'</div></section>').join("")+'<p class="help">'+(b.name==="Hen House"?"Chicken Coop":b.name==="Barn"?"Barn Blueprint":"Sin bonus de capacidad indicado en la referencia")+(b.name==="Pigpen"?"":' añade +5 de capacidad por nivel del edificio cuando está colocado y activo.')+'</p></article>').join("")+'</div>';
 }
 function calculateAnimalAffectionXP(farm,animalType,basePerCare,basePerNight){
  const effects=farm?calculateAnimalBoostEffects(farm,{},animalType):{careXpMultiplier:1,careXpFlat:0};
  const multiplier=effects.careXpMultiplier||1,flat=effects.careXpFlat||0;
  return {perCare:Number((Number(basePerCare||0)*multiplier+flat).toFixed(2)),perNight:Number((Number(basePerNight||0)*multiplier+flat*2).toFixed(2)),multiplier,flat,boosts:effects.careBoosts||[]};
 }
 function lovePanel(farm){
  const animals=[["Gallinas","Chicken"],["Vacas","Cow"],["Ovejas","Sheep"],["Cerdos","Pig"]];
  const fmt=value=>Number(value.toFixed(2)).toLocaleString("es-ES");
  const rows=DATA.loveRows.map(row=>{
   const toys=[...row.toys,...row.noToy];
   const base=(String(row.xp).match(/([0-9]+(?:\.[0-9]+)?)/g)||[]).map(Number);
   const perCare=base[0]||0,perNight=base[1]||perCare*2;
   const xpCells=animals.map(([label,type])=>{
    const projection=calculateAnimalAffectionXP(farm,type,perCare,perNight);
    return '<td><b>'+fmt(projection.perCare)+' XP</b><small>'+fmt(projection.perNight)+' XP/noche</small></td>';
   }).join("");
   return '<tr><td>'+row.level+'</td><td>'+esc(row.chances.join(" · ")||"—")+'</td>'+xpCells+animals.map((_,i)=>'<td>'+esc(toys[i]||"—")+'</td>').join("")+'</tr>';
  }).join("");
  return '<div class="animal-data-intro">Mientras duerme, cada animal puede recibir dos mimos por noche. XP ajustada con las habilidades y coleccionables activos del perfil conectado; sin perfil, se muestran los valores base.</div><div class="table-wrap"><table><thead><tr><th>Nivel</th><th>Probabilidad por herramienta</th><th>XP gallina</th><th>XP vaca</th><th>XP oveja</th><th>XP cerdo</th><th>Muñeco gallina</th><th>Muñeco vaca</th><th>Muñeco oveja</th><th>Muñeco cerdo</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="animal-note">Herramientas: Petting Hand +25 XP, Brush +40 XP, Music Box +50 XP. En el nivel 15 los animales ya no se despiertan con muñecos. Los bonus de XP se aplican a la XP de herramientas; los bonus fijos se suman por cada mimo.</div>';
 }
 function boostsPanel(){
  const scopes=["all","yield","feed","sleep","xp","capacity","other"];
  const kinds=["all","Coleccionable","Ropa","Habilidad","Temporal","Comida"];
  const animals=["all","Chicken","Cow","Sheep","Pig"];
  const shown=DATA.boosts.filter(b=>(state.scope==="all"||b.scope===state.scope)&&(state.kind==="all"||b.kind===state.kind)&&(state.animal==="all"||b.animals.includes(state.animal))&&(!state.query||(b.name+" "+b.effect+" "+b.kind+" "+b.tags.join(" ")).toLowerCase().includes(state.query)));
  return '<div class="animal-boost-controls"><label>Buscar boosts<input type="search" data-animal-boost-search placeholder="Nombre o efecto…" value="'+esc(state.query)+'"></label><div class="animal-filter-group"><b>Afecta a</b>'+scopes.map(v=>chip(v==="all"?"Todos":SCOPE_LABELS[v], "scope-filter",v,state.scope===v)).join("")+'</div><div class="animal-filter-group"><b>Animal</b>'+animals.map(v=>chip(v==="all"?"Todos":ANIMAL_LABELS[v],"animal-filter",v,state.animal===v)).join("")+'</div><div class="animal-filter-group"><b>Tipo</b>'+kinds.map(v=>chip(v==="all"?"Todos":v,"kind-filter",v,state.kind===v)).join("")+'</div><button type="button" class="btn btn-soft btn-sm" data-animal-filter-reset>Quitar filtros</button><span class="animal-boost-count">'+shown.length+' de '+DATA.boosts.length+' boosts</span></div><div class="animal-boost-grid">'+shown.map(b=>'<article class="animal-boost-card"><div class="animal-boost-title"><strong>'+esc(b.name)+'</strong><span>'+esc(b.kind)+'</span></div><p>'+esc(b.effect)+'</p><div class="animal-chip-list"><span>'+esc(SCOPE_LABELS[b.scope]||"Otros")+'</span>'+b.animals.map(a=>'<span>'+esc(ANIMAL_LABELS[a]||a)+'</span>').join("")+'</div></article>').join("")+'</div>'+(shown.length?"":'<p class="empty-state">No hay boosts que coincidan con esos filtros.</p>');
 }
 function boostAuditPanel(farm){
  if(!farm)return '<div class="card"><h3>Estado de los 75 boosts</h3><p>Conecta tu granja para detectar qué efectos están activos.</p></div>';
  const rows=auditBoosts(farm),active=rows.filter(item=>item.active),pending=rows.filter(item=>item.status==="Pendiente de conexión");
  const visible=rows.filter(item=>item.active||["Colocado · inactivo","En inventario · no equipado","En inventario · no activo","Colocado · expirado","Colocado · vigencia pendiente"].includes(item.status));
  return '<div class="card animal-boost-audit"><h3>Estado real de los boosts del perfil</h3><div class="grid grid-auto"><div class="metric-card"><div class="metric-label">Activos detectados</div><div class="metric-value">'+active.length+'</div></div><div class="metric-card"><div class="metric-label">Requieren otra fuente</div><div class="metric-value">'+pending.length+'</div></div><div class="metric-card"><div class="metric-label">Catálogo auditado</div><div class="metric-value">'+rows.length+'</div></div></div>'+(visible.length?'<div class="table-wrap"><table><thead><tr><th>Boost</th><th>Estado</th><th>Detalle de detección</th></tr></thead><tbody>'+visible.map(item=>'<tr><td>'+esc(item.name)+'</td><td>'+esc(item.status)+'</td><td>'+esc(item.detail)+'</td></tr>').join('')+'</tbody></table></div>':'<p>No se detectaron boosts activos o colocados en los campos conocidos del perfil.</p>')+'<p class="help">“No detectado” no prueba que no lo poseas: indica que no aparece en los campos del perfil inspeccionados. Los efectos temporales sin duración verificada no se activan automáticamente.</p></div>';
 }
 function animalPicker(){
  const choices=["Todos","Gallina","Vaca","Oveja","Cerdo"];
  return '<div class="animal-reference-picker"><b>Animal</b>'+choices.map(name=>'<button type="button" class="animal-filter-chip'+(state.animalSelection===name?" is-active":"")+'" data-animal-select="'+esc(name)+'" aria-pressed="'+(state.animalSelection===name)+'">'+esc(name)+'</button>').join("")+'</div>';
 }
 function filterAnimalReference(referenceHtml){
  return referenceHtml.replace(/<div class="animal-reference-entry" data-animal-reference="([^"]+)">/g,(match,name)=>state.animalSelection==="Todos"||name===state.animalSelection?match:match.replace("<div ","<div hidden "));
 }

 function auditBoosts(farm,now=Date.now()){
  if(!farm)return [];
  const collectibleLocations=[
   farm.collectibles,farm.home?.collectibles,
   farm.interior?.ground?.collectibles,farm.interior?.level_one?.collectibles
  ].filter(Boolean);
  const equippedSets=[
   farm.bumpkin?.equipped,
   ...Object.values(farm.farmHands?.bumpkins||{}).map(hand=>hand?.equipped).filter(Boolean)
  ].filter(Boolean);
  const skills=farm.bumpkin?.skills||{};
  const animalRecords=["henHouse","barn","pigpen"].flatMap(key=>
   Object.values(farm[key]?.animals||{}).filter(value=>value&&typeof value==="object")
  );
  const amount=value=>{
   if(typeof value==="number"||typeof value==="string")return Number(value)||0;
   if(value&&typeof value==="object")return Number(value.amount??value.quantity??value.value??value.count??value.balance)||0;
   return 0;
  };
  return DATA.boosts.map(boost=>{
   let status="No verificado",detail="El perfil no expone una condición activa reconocible.";
   let active=false,rank=null;
   if(boost.name==="Wrangler"||boost.name==="Barn Manager"){
    const owned=amount(farm.inventory?.[boost.name]);
    if(owned>0){active=true;status="Activo · inventario";detail="El motor del juego consulta este efecto directamente en inventory; cantidad "+owned+".";}
    else{status="No detectado";detail="No aparece en inventory.";}
   }else if(boost.kind==="Coleccionable"){
    const placements=collectibleLocations.flatMap(location=>{
     const value=location[boost.name];return Array.isArray(value)?value:value?[value]:[];
    }).filter(item=>item&&item.coordinates&&!item.removedAt);
    const ready=placements.filter(item=>(Number(item.readyAt)||0)<=now&&!item.used);
    const owned=amount(farm.inventory?.[boost.name]);
    if(ready.length){active=true;status="Activo · colocado";detail=ready.length+" colocación(es) listas y no usadas en collectibles.";}
    else if(placements.length){status="Colocado · inactivo";detail="La colocación no está lista o figura como usada.";}
    else if(owned>0){status="En inventario · no activo";detail="Hay "+owned+" en inventory, pero no aparece colocado.";}
    else{status="No detectado";detail="No aparece colocado ni en inventory.";}
   }else if(boost.kind==="Ropa"){
    const slots=equippedSets.flatMap(set=>Object.entries(set).filter(([,item])=>item===boost.name).map(([slot])=>slot));
    if(slots.length){active=true;status="Activo · equipado";detail="Equipado en "+slots.join(", ")+". Fuente: bumpkin.equipped / farmHands.equipped.";}
    else if(amount(farm.inventory?.[boost.name])>0){status="En inventario · no equipado";detail="Poseído, pero no equipado en el Bumpkin ni en farm hands.";}
    else{status="No detectado";detail="No aparece equipado ni en inventory.";}
   }else if(boost.kind==="Habilidad"){
    rank=Number(skills[boost.name])||0;
    if(rank>0){active=true;status="Activo · rango "+rank;detail="Rango leído directamente de bumpkin.skills.";}
    else{status="No detectado";detail="No se encontró rango positivo en bumpkin.skills.";}
   }else if(boost.kind==="Comida"){
    const matches=animalRecords.filter(animal=>{
     const buff=animal.feedBuff;
     return (buff?.name===boost.name||animal.feedBuffName===boost.name)&&Number(buff?.harvestsRemaining??animal.feedBuffRemaining??0)>0;
    });
    if(matches.length){active=true;status="Activo · "+matches.length+" animal(es)";detail="Buff presente en feedBuff con usos restantes.";}
    else{status="No detectado";detail="No aparece en feedBuff de los animales con usos restantes.";}
   }else if(boost.kind==="Temporal"){
    const placements=collectibleLocations.flatMap(location=>{
     const value=location[boost.name];return Array.isArray(value)?value:value?[value]:[];
    }).filter(item=>item&&item.coordinates&&!item.removedAt&&!item.used);
    if(boost.name==="Collie Shrine"||boost.name==="Bantam Shrine"){
     const current=placements.filter(item=>(Number(item.createdAt)||0)+7*24*60*60*1000+(Number(item.extendedMs)||0)>now);
     if(current.length){active=true;status="Activo · ventana temporal";detail="Vigente según createdAt + 7 días + extendedMs. Afecta comida y reduce 25% el próximo sueño mientras la ventana siga activa." ;}
     else{status=placements.length?"Colocado · expirado":"No detectado";detail=placements.length?"La ventana de 7 días terminó.":"No aparece colocado.";}
    }else{
     status=placements.length?"Colocado · vigencia pendiente":"No detectado";
     detail=placements.length?"Se detectó la colocación, pero su duración no se ha validado para este módulo.":"No aparece colocado.";
    }
   }else{
    status="Pendiente de conexión";detail="Este tipo requiere una fuente específica adicional.";
   }
   return {...boost,active,status,detail,rank};
  });
 }

 function getFeedXP(animalType,level,food){return Number(DATA.feedXP?.animalTypes?.[animalType]?.[String(level)]?.[food])||0;}
 function calculateAnimalFeedXP(farm,animal={},animalType,level,food,now=Date.now()){
  const beetle=DATA.beetles.find(item=>item.name===food);
  const base=beetle?Number(beetle.xp)||0:getFeedXP(animalType,level,food);
  if(!base)return {food,base:0,multiplier:1,amount:0,isBeetle:!!beetle,boosts:[]};
  const effects=calculateAnimalBoostEffects(farm,animal,animalType,now);
  const multiplier=Number((effects.mudXpMultiplier*effects.chonkyFeedXpMultiplier*(beetle?1:effects.pigOnesieXpMultiplier)).toFixed(6));
  const boosts=[];
  if(!beetle&&effects.pigOnesieXpMultiplier!==1)boosts.push({name:"Pig Onesie",value:effects.pigOnesieXpMultiplier});
  if(effects.chonkyFeedXpMultiplier!==1)boosts.push({name:"Chonky Feed",value:effects.chonkyFeedXpMultiplier});
  if(effects.mudXpMultiplier!==1)boosts.push({name:"Mud",value:effects.mudXpMultiplier});
  return {food,base,multiplier,amount:Number((base*multiplier).toFixed(2)),isBeetle:!!beetle,boosts};
 }
 function itemAmount(value){
  if(typeof value==="number"||typeof value==="string")return Number(value)||0;
  if(value&&typeof value==="object")return Number(value.amount??value.quantity??value.value??value.count??value.balance)||0;
  return 0;
 }
 function calculateAnimalBoostEffects(farm,animal={},animalType,now=Date.now()){
  const audit=auditBoosts(farm,now);
  const active=new Set(audit.filter(item=>item.active).map(item=>item.name));
  const skills=farm?.bumpkin?.skills||{};
  const rank=name=>Math.max(0,Math.min(3,Math.floor(Number(skills[name])||0)));
  const factors={feed:1,feedXp:1,pigOnesieXp:1,chonkyFeedXp:1,mudXp:1,sleep:1,sleepFixedMs:0,careXp:1,careXpFlat:0,bountyCoins:1,healingCost:1,sicknessChance:1};
  const feedBoosts=[],sleepBoosts=[],careBoosts=[];
  const applyFeed=(name,value,label)=>{
   if(!active.has(name))return;
   factors.feed*=value;feedBoosts.push({name,value,label});
  };
  const feedBuff=animal?.feedBuff;
  const hasFeedBuff=feedBuff&&Number(feedBuff.harvestsRemaining)>0;
  if(animalType==="Chicken"){
   applyFeed("Bantam Shrine",0.95,"Comida ×0.95 · ventana temporal");
   applyFeed("Fat Chicken",0.9,"Comida ×0.9");
   applyFeed("Cluckulator",0.75,"Comida ×0.75");
  }
  if(animalType==="Cow"){applyFeed("Collie Shrine",0.95,"Comida ×0.95 · ventana temporal");applyFeed("Dr Cow",0.95,"Comida ×0.95");}
  if(animalType==="Sheep"){applyFeed("Collie Shrine",0.95,"Comida ×0.95 · ventana temporal");applyFeed("Mermaid Sheep",0.95,"Comida ×0.95");}
  if(animalType==="Cow"||animalType==="Sheep")applyFeed("Infernal Bullwhip",0.5,"Comida ×0.5");
  const efficient=rank("Efficient Feeding");
  if(efficient){const value=[0.95,0.94,0.925][efficient-1];factors.feed*=value;feedBoosts.push({name:"Efficient Feeding",value,label:"Comida ×"+value+" (rango "+efficient+")"});}
  const diets=[["Clucky Grazing","Chicken"],["Sheepwise Diet","Sheep"],["Cow-Smart Nutrition","Cow"],["Swill Savvy","Pig"]];
  for(const [name,target] of diets){
   const level=rank(name);if(!level)continue;
   const value=animalType===target?[0.75,0.65,0.5][level-1]:[1.5,1.55,1.65][level-1];
   factors.feed*=value;feedBoosts.push({name,value,label:"Comida ×"+value+" (rango "+level+")"});
  }
  const pigOnesie=active.has("Pig Onesie");
  if(pigOnesie){factors.pigOnesieXp=1.05;factors.feedXp*=1.05;feedBoosts.push({name:"Pig Onesie",value:1.05,label:"XP de comida ×1.05 (no escarabajos)"});}
  if(animal?.mud&&Number(animal.mud.harvestsRemaining)>0){factors.mudXp=1.25;feedBoosts.push({name:"Mud",value:1.25,label:"XP de comida ×1.25 (incluye escarabajos)"});}
  const chonky=rank("Chonky Feed");
  if(chonky){
   const xp=[2,2.5,3][chonky-1],quantity=[1.5,1.75,2][chonky-1];
   factors.feed*=quantity;factors.chonkyFeedXp=xp;factors.feedXp*=xp;
   feedBoosts.push({name:"Chonky Feed",value:quantity,label:"Comida ×"+quantity+"; XP ×"+xp+" (rango "+chonky+")"});
  }
  if(hasFeedBuff&&feedBuff.name==="Honey Treat"){
   factors.feed*=0.75;feedBoosts.push({name:"Honey Treat",value:0.75,label:"Comida ×0.75 · "+feedBuff.harvestsRemaining+" usos"});
  }
  if(animalType==="Chicken"){
   if(active.has("Bantam Shrine")){factors.sleep*=0.75;sleepBoosts.push({name:"Bantam Shrine",value:0.75,label:"Sueño ×0.75 · ventana temporal activa"});}
   for(const [name,value,label] of [["El Pollo Veloz",null,"Sueño −2 h"],["Speed Chicken",0.9,"Sueño ×0.9"],["Janitor Chicken",0.95,"Sueño ×0.95"],["Flamingo Chicken",0.975,"Sueño ×0.975"]]){
    if(!active.has(name))continue;
    if(value===null)factors.sleepFixedMs+=2*60*60*1000;else factors.sleep*=value;
    sleepBoosts.push({name,value,label});
   }
  }
  if(animalType==="Sheep"){
   if(active.has("Collie Shrine")){factors.sleep*=0.75;sleepBoosts.push({name:"Collie Shrine",value:0.75,label:"Sueño ×0.75 · ventana temporal activa"});}
   for(const [name,value] of [["Dream Scarf",0.8],["Farm Dog",0.75],["Beetle Sheep",0.925]])if(active.has(name)){factors.sleep*=value;sleepBoosts.push({name,value,label:"Sueño ×"+value});}
  }
  if(animalType==="Cow"){
   if(active.has("Collie Shrine"))sleepBoosts.push({name:"Collie Shrine",value:0.75,label:"Sueño −25% durante ventana · proyección temporal pendiente"});
   for(const [name,value] of [["Mammoth",0.75],["Ascended Cow",0.975]])if(active.has(name)){factors.sleep*=value;sleepBoosts.push({name,value,label:"Sueño ×"+value});}
  }
  if(itemAmount(farm?.inventory?.Wrangler)>0){factors.sleep*=0.9;sleepBoosts.push({name:"Wrangler",value:0.9,label:"Sueño ×0.9"});}
  const restless=rank("Restless Animals");
  if(restless){const value=[0.9,0.85,0.8][restless-1];factors.sleep*=value;sleepBoosts.push({name:"Restless Animals",value,label:"Sueño ×"+value+" (rango "+restless+")"});}
  if(hasFeedBuff&&feedBuff.name==="Truffle Seasoning"){
   factors.sleep*=0.5;sleepBoosts.push({name:"Truffle Seasoning",value:0.5,label:"Próximo sueño ×0.5 · "+feedBuff.harvestsRemaining+" usos"});
  }
  const careRank=rank("Heartwarming Instruments");
  if(careRank){factors.careXp=[1.5,1.6,1.7][careRank-1];careBoosts.push({name:"Heartwarming Instruments",value:factors.careXp,label:"XP de herramientas de cariño ×"+factors.careXp});}
  if(animalType==="Cow"&&active.has("Baby Cow")){factors.careXpFlat+=10;careBoosts.push({name:"Baby Cow",value:10,label:"+10 XP al mimar vacas"});}
  if(animalType==="Sheep"&&active.has("Spa Sheep")){factors.careXpFlat+=5;careBoosts.push({name:"Spa Sheep",value:5,label:"+5 XP al mimar ovejas"});}
  const bountyRank=rank("Bountiful Bounties");
  if(bountyRank){factors.bountyCoins=[1.5,1.75,2][bountyRank-1];careBoosts.push({name:"Bountiful Bounties",value:factors.bountyCoins,label:"Recompensas de animales ×"+factors.bountyCoins+" Coins"});}
  if(rank("Healthy Livestock")){factors.sicknessChance=0.5;careBoosts.push({name:"Healthy Livestock",value:0.5,label:"Probabilidad de enfermedad ×0.5"});}
  if(active.has("Oracle Syringe")){factors.healingCost=0;careBoosts.push({name:"Oracle Syringe",value:0,label:"Curar animales: gratis"});}
  else if(active.has("Medic Apron")){factors.healingCost=0.5;careBoosts.push({name:"Medic Apron",value:0.5,label:"Coste de curación ×0.5"});}
  const kaleRank=rank("Kale Mix");
  if(kaleRank){const kale=[3,2.5,2][kaleRank-1];careBoosts.push({name:"Kale Mix",value:kale,label:"Mixed Grain: "+kale+" Kale"});}
  const rouseRank=rank("Barnyard Rouse");
  if(rouseRank){const cooldown=[5,4,3.5][rouseRank-1];careBoosts.push({name:"Barnyard Rouse",value:cooldown,label:"Despertar global · recarga "+cooldown+" días"});}
  if(active.has("Vibraphone"))careBoosts.push({name:"Vibraphone",value:6,label:"Salt Lick / Honey Treat: 6 producciones"});
  const freeFeed=animalType==="Chicken"&&active.has("Gold Egg")?"Gold Egg":animalType==="Cow"&&active.has("Golden Cow")?"Golden Cow":animalType==="Sheep"&&active.has("Golden Sheep")?"Golden Sheep":null;
  const sleepDurationMs=Math.max(0,(24*60*60*1000-factors.sleepFixedMs)*factors.sleep);
  return {feedMultiplier:factors.feed,feedXpMultiplier:factors.feedXp,pigOnesieXpMultiplier:factors.pigOnesieXp,chonkyFeedXpMultiplier:factors.chonkyFeedXp,mudXpMultiplier:factors.mudXp,sleepMultiplier:factors.sleep,sleepFixedMs:factors.sleepFixedMs,sleepDurationMs,careXpMultiplier:factors.careXp,careXpFlat:factors.careXpFlat,bountyCoinMultiplier:factors.bountyCoins,healingCostMultiplier:factors.healingCost,sicknessChanceMultiplier:factors.sicknessChance,feedBoosts,sleepBoosts,careBoosts,freeFeed,feedVerified:true,sleepVerified:true};
 }


 function getAnimalBudYieldBoost(farm,resource){
  const aura={Basic:1.05,Green:1.2,Rare:2,Mythical:5};
  const buds=farm?.buds&&typeof farm.buds==="object"?Object.entries(farm.buds):[];
  let best={amount:0,name:null};
  for(const [id,bud] of buds){
   if(!bud||!bud.coordinates)continue;
   const typeBoost=bud.type==="Retreat"?0.2:0;
   const stemBoost=resource==="Egg"&&bud.stem==="Egg Head"?0.2:0;
   const boost=Number(((typeBoost+stemBoost)*(aura[bud.aura]||1)).toFixed(4));
   if(boost>best.amount)best={amount:boost,name:"Bud #"+id};
  }
  return best;
 }
 function calculateAnimalProduce(farm,animal={},animalType,level=1){
  if(level===null||level===undefined||!Number.isFinite(Number(level)))return [];
  const drops={
   Chicken:{1:{Egg:1},2:{Egg:1},3:{Egg:1,Feather:1},4:{Egg:2,Feather:1},5:{Egg:2,Feather:1},6:{Egg:2,Feather:1},7:{Egg:2,Feather:1},8:{Egg:3,Feather:1},9:{Egg:3,Feather:2},10:{Egg:3,Feather:2},11:{Egg:3,Feather:2},12:{Egg:3,Feather:2},13:{Egg:4,Feather:2},14:{Egg:4,Feather:2},15:{Egg:5,Feather:3}},
   Cow:{1:{Milk:1,Leather:1},2:{Milk:1,Leather:1},3:{Milk:1,Leather:1},4:{Milk:2,Leather:1},5:{Milk:2,Leather:1},6:{Milk:2,Leather:2},7:{Milk:2,Leather:2},8:{Milk:3,Leather:2},9:{Milk:3,Leather:2},10:{Milk:3,Leather:3},11:{Milk:3,Leather:3},12:{Milk:3,Leather:3},13:{Milk:3,Leather:3},14:{Milk:3,Leather:3},15:{Milk:4,Leather:4}},
   Sheep:{1:{Wool:1,"Merino Wool":1},2:{Wool:1,"Merino Wool":1},3:{Wool:1,"Merino Wool":1},4:{Wool:2,"Merino Wool":1},5:{Wool:2,"Merino Wool":1},6:{Wool:2,"Merino Wool":2},7:{Wool:2,"Merino Wool":2},8:{Wool:3,"Merino Wool":2},9:{Wool:3,"Merino Wool":2},10:{Wool:3,"Merino Wool":3},11:{Wool:3,"Merino Wool":3},12:{Wool:3,"Merino Wool":3},13:{Wool:3,"Merino Wool":3},14:{Wool:3,"Merino Wool":3},15:{Wool:4,"Merino Wool":4}},
   Pig:{1:{Truffle:1},2:{Truffle:1},3:{Truffle:1},4:{Truffle:2},5:{Truffle:2},6:{Truffle:2},7:{Truffle:2},8:{Truffle:3},9:{Truffle:3},10:{Truffle:3},11:{Truffle:3},12:{Truffle:3},13:{Truffle:3},14:{Truffle:3},15:{Truffle:4}}
  };
  const base=drops[animalType]?.[Math.max(1,Math.min(15,Number(level)||1))]||{};
  const audit=auditBoosts(farm);
  const active=new Set(audit.filter(item=>item.active).map(item=>item.name));
  const skills=farm?.bumpkin?.skills||{};
  const rank=name=>Math.max(0,Math.min(3,Math.floor(Number(skills[name])||0)));
  const inventoryAmount=itemAmount(farm?.inventory?.["Barn Manager"]);
  const multiplier=(Number(animal?.multiplier)||1)*(animal?.feedBuff?.name==="Salt Lick"&&Number(animal.feedBuff.harvestsRemaining)>0?1.05:1);
  const add=(resource)=>{
   let flat=0;const used=[];
   const plus=(name,value,condition=true)=>{if(condition){flat+=value;used.push({name,value});}};
   if(resource==="Egg"){
    plus("Chicken Coop",1,active.has("Chicken Coop"));
    for(const [name,value] of [["Rich Chicken",0.1],["Undead Rooster",0.1],["Ayam Cemani",0.2],["Squid Chicken",0.1],["Ascended Chicken",0.1]])plus(name,value,active.has(name));
    const abundant=rank("Abundant Harvest");if(abundant)plus("Abundant Harvest",[0.2,0.35,0.5][abundant-1]);
   }
   if(resource==="Feather"){
    plus("Chicken Suit",1,active.has("Chicken Suit"));
    plus("Alien Chicken",0.1,active.has("Alien Chicken"));
   }
   if(resource==="Wool"){
    plus("Black Sheep Onesie",2,active.has("Black Sheep Onesie"));
    plus("White Sheep Onesie",0.25,active.has("White Sheep Onesie"));
    plus("Astronaut Sheep",0.1,active.has("Astronaut Sheep"));
    plus("Ascended Sheep",0.05,active.has("Ascended Sheep"));
    const abundant=rank("Abundant Harvest");if(abundant)plus("Abundant Harvest",[0.2,0.35,0.5][abundant-1]);
   }
   if(resource==="Merino Wool"){
    plus("Merino Jumper",1,active.has("Merino Jumper"));
    plus("Toxic Tuft",0.1,active.has("Toxic Tuft"));
   }
   if(resource==="Milk"){
    plus("Longhorn Cowfish",0.2,active.has("Longhorn Cowfish"));
    plus("Spa Cow",0.1,active.has("Spa Cow"));
    plus("Milk Apron",0.5,active.has("Milk Apron"));
    plus("Cowbell Necklace",2,active.has("Cowbell Necklace"));
    const abundant=rank("Abundant Harvest");if(abundant)plus("Abundant Harvest",[0.2,0.35,0.5][abundant-1]);
   }
   if(resource==="Leather"){
    plus("Moo-ver",0.25,active.has("Moo-ver"));
    plus("Mootant",0.1,active.has("Mootant"));
    plus("Training Whistle",1,active.has("Training Whistle"));
   }
   const fine=rank("Fine Fibers");
   if(["Feather","Leather","Merino Wool"].includes(resource)&&fine)plus("Fine Fibers",[0.1,0.15,0.2][fine-1]);
   const fibreSkills=[["Featherweight","Feather", [0.35,0.45,0.55],[0.1,0.15,0.2]],["Merino Whisperer","Merino Wool",[0.35,0.6,0.9],[0.1,0.15,0.2]],["Leathercraft Mastery","Leather",[0.35,0.6,0.8],[0.1,0.15,0.2]]];
   for(const [name,favoured,buffs,debuffs] of fibreSkills){
    const level=rank(name);if(!level)continue;
    const value=resource===favoured?buffs[level-1]:(["Feather","Leather","Merino Wool"].includes(resource)?-debuffs[level-1]:0);
    if(value)plus(name,value);
   }
   if(resource==="Wool"||resource==="Milk"){
    const baleEconomy=!!skills["Bale Economy"];
    if(active.has("Bale")&&(resource==="Milk"||baleEconomy)){
     const double=rank("Double Bale");const baseBale=0.1,value=baseBale*(double?[2,2.5,3][double-1]:1);
     flat+=value;used.push({name:"Bale",value:baseBale});if(double)used.push({name:"Double Bale",value});
     if(baleEconomy&&resource!=="Egg")used.push({name:"Bale Economy",value:0.1});
    }
   }
   if(resource==="Egg"&&active.has("Bale")){
    const double=rank("Double Bale");const baseBale=0.1,value=baseBale*(double?[2,2.5,3][double-1]:1);
    flat+=value;used.push({name:"Bale",value:baseBale});if(double)used.push({name:"Double Bale",value});
   }
   if(active.has("Cattlegrim"))plus("Cattlegrim",0.25);
   if(inventoryAmount>0)plus("Barn Manager",0.1);
   let effectiveMultiplier=multiplier;
   if(Number(animal?.multiplier)>0&&Number(animal.multiplier)!==1)used.push({name:"Animal multiplier",value:"×"+Number(animal.multiplier)});
   if(animal?.feedBuff?.name==="Salt Lick"&&Number(animal.feedBuff.harvestsRemaining)>0)used.push({name:"Salt Lick",value:"×1.05"});
   if(resource==="Truffle"){
    const truffle=rank("Truffle Yield");if(truffle){const value=[1.1,1.2,1.3][truffle-1];effectiveMultiplier*=value;used.push({name:"Truffle Yield",value:"×"+value});}
   }
   const amountBeforeFlat=(Number(base[resource])||0)*effectiveMultiplier;
   const budBoost=getAnimalBudYieldBoost(farm,resource);
   if(budBoost.amount>0){flat+=budBoost.amount;used.push({name:budBoost.name,value:budBoost.amount});}
   const result=Number((amountBeforeFlat+flat).toFixed(2));
   return {resource,base:Number(base[resource])||0,multiplier:Number(effectiveMultiplier.toFixed(6)),flat:Number(flat.toFixed(2)),amount:result,boosts:used};
  };
  return Object.keys(base).map(add);
 }


 function calculatePigBristlePayout(farm,pig={},level,sick=false){
  const bristlesByLevel=[0,0,0,1,1,2,3,3,4,5,6,6,7,8,9,12];
  const numericLevel=Math.max(0,Math.min(15,Math.floor(Number(level)||0)));
  const base=bristlesByLevel[numericLevel]||0;
  if(numericLevel<3)return {eligible:false,level:numericLevel,base,beforeSickness:0,amount:0,boosts:[],reason:"Un cerdo debe alcanzar el nivel 3."};
  const audit=auditBoosts(farm);
  const active=new Set(audit.filter(item=>item.active).map(item=>item.name));
  const skills=farm?.bumpkin?.skills||{};
  const rank=Math.max(0,Math.min(3,Math.floor(Number(skills["Bristle Payout"])||0)));
  const payoutMultiplier=rank?[1.1,1.2,1.3][rank-1]:1;
  const animalMultiplier=Number(pig?.multiplier)||1;
  const saltLick=pig?.feedBuff?.name==="Salt Lick"?1.05:1;
  const boosts=[];
  let beforeSickness=base*payoutMultiplier*animalMultiplier*saltLick;
  if(rank)boosts.push({name:"Bristle Payout",value:"×"+payoutMultiplier});
  if(animalMultiplier!==1)boosts.push({name:"Multiplicador del cerdo",value:"×"+animalMultiplier});
  if(saltLick!==1)boosts.push({name:"Salt Lick",value:"×1.05"});
  if(active.has("Cattlegrim")){beforeSickness+=0.25;boosts.push({name:"Cattlegrim",value:0.25});}
  if(itemAmount(farm?.inventory?.["Barn Manager"])>0){beforeSickness+=0.1;boosts.push({name:"Barn Manager",value:0.1});}
  const budBoost=getAnimalBudYieldBoost(farm,"Pig Bristles");
  if(budBoost.amount>0){beforeSickness+=budBoost.amount;boosts.push({name:budBoost.name,value:budBoost.amount});}
  beforeSickness=Number(beforeSickness.toFixed(2));
  const sickPenalty=sick?0.75:1;
  const amount=sick?Math.round((beforeSickness*sickPenalty+Number.EPSILON)*100)/100:beforeSickness;
  if(sick)boosts.push({name:"Enfermedad",value:"×0.75"});
  return {eligible:true,level:numericLevel,base,beforeSickness,amount,payoutMultiplier,animalMultiplier,saltLick,sickPenalty,boosts,reason:sick?"Reducción por enfermedad aplicada al final y redondeada a 2 decimales.":"Recompensa estimada; el cerdo debe estar despierto para entregarlo."};
 }

 function render(referenceHtml,farm=null){
  window.__ALARMASFL_FARM_CONTEXT=farm;
  referenceHtml=filterAnimalReference(referenceHtml);
  return '<section class="animal-sim"><div class="animal-sim-tabs" role="tablist" aria-label="Herramienta de animales">'+tab("animals","Animales")+tab("food","Comida")+tab("buildings","Edificios")+tab("love","Cariño")+tab("boosts","Boosts <span>75</span>")+'</div><div class="animal-sim-panel" data-animal-panel="animals" '+(state.tab!=="animals"?"hidden":"")+'>'+animalPicker()+referenceHtml+'</div><div class="animal-sim-panel" data-animal-panel="food" '+(state.tab!=="food"?"hidden":"")+'>'+foodsPanel(farm)+'</div><div class="animal-sim-panel" data-animal-panel="buildings" '+(state.tab!=="buildings"?"hidden":"")+'>'+buildingsPanel()+'</div><div class="animal-sim-panel" data-animal-panel="love" '+(state.tab!=="love"?"hidden":"")+'>'+lovePanel(farm)+'</div><div class="animal-sim-panel" data-animal-panel="boosts" '+(state.tab!=="boosts"?"hidden":"")+'>'+boostsPanel()+boostAuditPanel(farm)+'</div><p class="animal-source-note">Referencia funcional: PrimerasCrypto · Datos reconstruidos en AlarmaSFL. Los precios no disponibles permanecen pendientes; no se sustituyen por precios NPC.</p></section>';
 }
 function refreshBoosts(){
  const root=document.querySelector(".animal-sim-panel[data-animal-panel=boosts]");
  if(root)root.innerHTML=boostsPanel();
 }
 document.addEventListener("click",event=>{
  const t=event.target.closest("[data-animal-tab],[data-animal-select],[data-scope-filter],[data-animal-filter],[data-kind-filter],[data-animal-filter-reset]");
  if(!t)return;
  if(t.hasAttribute("data-animal-select")){
   state.animalSelection=t.dataset.animalSelect;
   document.querySelectorAll("[data-animal-select]").forEach(x=>{const active=x===t;x.classList.toggle("is-active",active);x.setAttribute("aria-pressed",String(active));});
   document.querySelectorAll("[data-animal-reference]").forEach(x=>x.hidden=state.animalSelection!=="Todos"&&x.dataset.animalReference!==state.animalSelection);
  }else if(t.hasAttribute("data-animal-tab")){
   state.tab=t.dataset.animalTab;
   const root=t.closest(".animal-sim");if(!root)return;
   root.querySelectorAll("[data-animal-tab]").forEach(x=>{const active=x===t;x.classList.toggle("is-active",active);x.setAttribute("aria-selected",String(active));});
   root.querySelectorAll("[data-animal-panel]").forEach(x=>x.hidden=x.dataset.animalPanel!==state.tab);
  }else if(t.hasAttribute("data-scope-filter")){state.scope=t.dataset.scopeFilter;refreshBoosts();}
  else if(t.hasAttribute("data-animal-filter")){state.animal=t.dataset.animalFilter;refreshBoosts();}
  else if(t.hasAttribute("data-kind-filter")){state.kind=t.dataset.kindFilter;refreshBoosts();}
  else if(t.hasAttribute("data-animal-filter-reset")){state.scope=state.animal=state.kind="all";state.query="";refreshBoosts();}
 });
 document.addEventListener("input",event=>{
  if(event.target.matches("[data-animal-boost-search]")){state.query=event.target.value;const pos=event.target.selectionStart;refreshBoosts();const next=document.querySelector("[data-animal-boost-search]");next?.focus();next?.setSelectionRange(pos,pos);}
 });
 document.addEventListener("change",event=>{
  if(!event.target.matches("[data-feed-xp-animal],[data-feed-xp-level],[data-feed-xp-food],[data-feed-xp-mud]"))return;
  const panel=event.target.closest(".animal-sim-panel");
  if(!panel)return;
  const animalType=panel.querySelector("[data-feed-xp-animal]")?.value||"Chicken";
  const level=Number(panel.querySelector("[data-feed-xp-level]")?.value||1);
  const foodSelect=panel.querySelector("[data-feed-xp-food]");
  const foods=[...Object.keys(DATA.feedXP.animalTypes[animalType]?.[String(level)]||{}),...DATA.beetles.map(item=>item.name)];
  const currentFood=foodSelect?.value;
  if(foodSelect&&(!foods.includes(currentFood)||event.target.matches("[data-feed-xp-animal],[data-feed-xp-level]"))){
   foodSelect.innerHTML=foods.map(value=>'<option value="'+esc(value)+'">'+esc(value)+'</option>').join("");
   if(foods.includes(currentFood)&&event.target.matches("[data-feed-xp-level]"))foodSelect.value=currentFood;
  }
  const food=foodSelect?.value||"";
  const mud=!!panel.querySelector("[data-feed-xp-mud]")?.checked;
  const output=panel.querySelector("[data-feed-xp-result]");
  if(output)output.innerHTML=feedXPResult(window.__ALARMASFL_FARM_CONTEXT||null,animalType,level,food,mud);
 });
 window.AlarmSFLAnimalSimulator={render,auditBoosts,calculateAnimalBoostEffects,calculateAnimalAffectionXP,calculateAnimalProduce,calculatePigBristlePayout,getFeedXP,calculateAnimalFeedXP};
})();