/* Fishing reference catalogue transcribed from ChuckFresco.
 * Source: https://chuckfresco.com/sfl/fishing
 * No capture rates are inferred: this file stores only fields present in the supplied guide.
 */
(function(root){
  "use strict";
  root.ALARMASFL_FISHING = {
    source: "ChuckFresco",
    sourceUrl: "https://chuckfresco.com/sfl/fishing",
    fishMarketUrl: "https://chuckfresco.com/sfl/fish-market",
    marineMarvelsUrl: "https://chuckfresco.com/sfl/marine-marvels",
    seasons: ["Primavera", "Verano", "Otoño", "Invierno"],
    baits: ["Earthworm", "Grub", "Red Wiggler", "Fishing Lure"],
    fish: [
      {name:"Anchovy",seasons:["Primavera","Verano","Otoño","Invierno"],baits:["Earthworm"],likes:["Carrot","Egg"],marketBaits:["Fish Flake"]},
      {name:"Angelfish",seasons:["Primavera","Verano","Otoño","Invierno"],baits:["Grub","Fishing Lure"],likes:["Banana"],marketBaits:["Fish Flake"]},
      {name:"Barred Knifejaw",seasons:["Primavera","Verano"],baits:["Grub","Fishing Lure"],likes:["Anchovy"],marketBaits:["Fish Oil","Crab Stick"]},
      {name:"Blue Marlin",seasons:["Verano","Invierno"],baits:["Grub","Red Wiggler","Fishing Lure"],likes:["Wheat"],marketBaits:["Fish Stick"]},
      {name:"Blowfish",seasons:["Invierno"],baits:["Earthworm"],likes:["Yam"],marketBaits:["Fish Flake"]},
      {name:"Butterflyfish",seasons:["Verano","Otoño"],baits:["Earthworm"],likes:["Sunflower"],marketBaits:["Fish Flake"]},
      {name:"Clownfish",seasons:["Verano","Invierno"],baits:["Earthworm"],likes:["Cabbage"],marketBaits:["Fish Flake"]},
      {name:"Cobia",seasons:["Verano"],baits:["Red Wiggler"],likes:["Broccoli"],marketBaits:["Fish Stick"]},
      {name:"Coelacanth",seasons:["Primavera","Invierno"],baits:["Red Wiggler","Fishing Lure"],likes:["Cabbage"],marketBaits:["Fish Oil"]},
      {name:"Football fish",seasons:["Invierno"],baits:["Red Wiggler","Fishing Lure"],likes:["Sunflower"],marketBaits:["Fish Stick"]},
      {name:"Halibut",seasons:["Primavera","Otoño"],baits:["Earthworm"],likes:["Anchovy"],marketBaits:["Fish Flake"]},
      {name:"Hammerhead shark",seasons:["Verano","Otoño"],baits:["Grub","Fishing Lure"],likes:["Iron"],marketBaits:["Fish Stick"]},
      {name:"Horse Mackerel",seasons:["Verano","Invierno"],baits:["Earthworm"],likes:["Blueberry"],marketBaits:["Fish Flake"]},
      {name:"Mahi Mahi",seasons:["Verano","Otoño"],baits:["Grub","Red Wiggler","Fishing Lure"],likes:["Corn"],marketBaits:["Fish Stick"]},
      {name:"Moray Eel",seasons:["Verano","Otoño"],baits:["Earthworm","Grub","Fishing Lure"],likes:["Gold"],marketBaits:["Fish Flake"]},
      {name:"Muskellunge",seasons:["Otoño"],baits:["Earthworm"],likes:["Turnip"],marketBaits:["Fish Flake"]},
      {name:"Napoleanfish",seasons:["Verano","Otoño"],baits:["Grub","Fishing Lure"],likes:["Carrot"],marketBaits:["Fish Flake"]},
      {name:"Oarfish",seasons:["Primavera","Invierno"],baits:["Red Wiggler","Fishing Lure"],likes:["Kale"],marketBaits:["Fish Stick"]},
      {name:"Olive Flounder",seasons:["Primavera","Otoño"],baits:["Earthworm","Grub","Fishing Lure"],likes:["Rhubarb"],marketBaits:["Fish Flake"]},
      {name:"Parrotfish",seasons:["Primavera","Verano"],baits:["Red Wiggler","Fishing Lure"],likes:["Seaweed"],marketBaits:["Crab Stick"]},
      {name:"Porgy",seasons:["Primavera"],baits:["Earthworm"],likes:["Yam"],marketBaits:["Fish Flake"]},
      {name:"Ray",seasons:["Primavera","Verano"],baits:["Grub","Fishing Lure"],likes:["Squid"],marketBaits:["Fish Flake"]},
      {name:"Red Snapper",seasons:["Primavera","Verano","Otoño","Invierno"],baits:["Grub","Red Wiggler","Fishing Lure"],likes:["Apple","Honey"],marketBaits:[]},
      {name:"Rock Blackfish",seasons:["Otoño"],baits:["Grub"],likes:["Onion"],marketBaits:["Fish Stick"]},
      {name:"Saw Shark",seasons:["Primavera","Verano"],baits:["Red Wiggler","Fishing Lure"],likes:["Red Snapper","Speed Chicken"],marketBaits:["Fish Oil"]},
      {name:"Sea Bass",seasons:["Primavera","Otoño"],baits:["Earthworm"],likes:["Anchovy"],marketBaits:["Fish Flake"]},
      {name:"Sea Horse",seasons:["Primavera","Verano"],baits:["Earthworm"],likes:["Seaweed"],marketBaits:["Fish Flake"]},
      {name:"Squid",seasons:["Primavera","Invierno"],baits:["Earthworm"],likes:["Eggplant","Onion"],marketBaits:["Fish Flake"]},
      {name:"Sunfish",seasons:["Verano","Otoño"],baits:["Red Wiggler","Fishing Lure"],likes:["Horse Mackerel"],marketBaits:["Fish Stick"]},
      {name:"Surgeonfish",seasons:["Verano","Otoño"],baits:["Grub","Fishing Lure"],likes:["Orange"],marketBaits:["Fish Flake"]},
      {name:"Trout",seasons:["Invierno"],baits:["Red Wiggler"],likes:["Pepper"],marketBaits:["Fish Oil"]},
      {name:"Tuna",seasons:["Primavera","Verano","Otoño","Invierno"],baits:["Grub","Red Wiggler","Fishing Lure"],likes:["Orange","Wild Mushroom"],marketBaits:["Fish Stick"]},
      {name:"Tilapia",seasons:["Verano"],baits:["Grub"],likes:["Zucchini"],marketBaits:["Fish Flake"]},
      {name:"Walleye",seasons:["Invierno"],baits:["Grub"],likes:["Broccoli"],marketBaits:["Fish Flake"]},
      {name:"Weakfish",seasons:["Primavera"],baits:["Red Wiggler"],likes:["Artichoke"],marketBaits:["Fish Stick"]},
      {name:"Whale Shark",seasons:["Verano","Invierno"],baits:["Red Wiggler","Fishing Lure"],likes:["Crab","Fat Chicken"],marketBaits:["Crab Stick"]},
      {name:"White Shark",seasons:["Verano","Invierno"],baits:["Red Wiggler","Fishing Lure"],likes:["Tuna"],marketBaits:["Crab Stick"]},
      {name:"Zebra Turkeyfish",seasons:["Primavera","Verano"],baits:["Grub","Fishing Lure"],likes:["Beetroot","Rhubarb"],marketBaits:["Fish Flake"]}
    ],
    // Pixel-art sprites resolved against the official Sunflower Land asset tree.
    // ChuckFresco / PrimerasCrypto URLs supplied by the user are kept as primary
    // sources where available; official game art is used as fallback or completion.
    sprites: {
      "Anchovy": {
        url: "https://chuckfresco.com/assets/sunflower-land/fishing/imgi_11_Anchovy.png",
        fallback: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/anchovy.png",
        source: "ChuckFresco"
      },
      "Angelfish": {
        url: "https://chuckfresco.com/assets/sunflower-land/fishing/imgi_96_Angelfish.png",
        fallback: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/angel_fish.png",
        source: "ChuckFresco"
      },
      "Barred Knifejaw": {
        url: "https://primerascripto.com/sprites/items/barred_knifejaw.png",
        fallback: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/barred_knifejaw.png",
        source: "PrimerasCrypto"
      },
      "Blue Marlin": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/blue_marlin.png", source: "Sunflower Land" },
      "Blowfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/blowfish.png", source: "Sunflower Land" },
      "Butterflyfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/butterfly_fish.png", source: "Sunflower Land" },
      "Clownfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/clownfish.png", source: "Sunflower Land" },
      "Cobia": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/copia.png", source: "Sunflower Land · archivo oficial copia.png" },
      "Coelacanth": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/coelacanth.png", source: "Sunflower Land" },
      "Football fish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/football_fish.png", source: "Sunflower Land" },
      "Halibut": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/halibut.png", source: "Sunflower Land" },
      "Hammerhead shark": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/hammerhead_shark.png", source: "Sunflower Land" },
      "Horse Mackerel": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/horse_mackerel.png", source: "Sunflower Land" },
      "Mahi Mahi": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/mahi_mahi.png", source: "Sunflower Land" },
      "Moray Eel": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/moray_eel.png", source: "Sunflower Land" },
      "Muskellunge": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/muskellunge.png", source: "Sunflower Land" },
      "Napoleanfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/napoleonfish.png", source: "Sunflower Land" },
      "Oarfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/oarfish.png", source: "Sunflower Land" },
      "Olive Flounder": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/olive_flounder.png", source: "Sunflower Land" },
      "Parrotfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/parrot_fish.png", source: "Sunflower Land" },
      "Porgy": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/porgy.png", source: "Sunflower Land" },
      "Ray": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/ray.png", source: "Sunflower Land" },
      "Red Snapper": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/red_snapper.png", source: "Sunflower Land" },
      "Rock Blackfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/rock_blackfish.png", source: "Sunflower Land" },
      "Saw Shark": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/saw_shark.png", source: "Sunflower Land" },
      "Sea Bass": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/sea_bass.png", source: "Sunflower Land" },
      "Sea Horse": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/seahorse.png", source: "Sunflower Land" },
      "Squid": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/squid.png", source: "Sunflower Land" },
      "Sunfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/sunfish.png", source: "Sunflower Land" },
      "Surgeonfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/surgeonfish.png", source: "Sunflower Land" },
      "Trout": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/trout.png", source: "Sunflower Land" },
      "Tuna": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/tuna.png", source: "Sunflower Land" },
      "Tilapia": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/tilapia.png", source: "Sunflower Land" },
      "Walleye": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/walleye.png", source: "Sunflower Land" },
      "Weakfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/weak_fish.png", source: "Sunflower Land" },
      "Whale Shark": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/whale_shark.png", source: "Sunflower Land" },
      "White Shark": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/white_shark.png", source: "Sunflower Land" },
      "Zebra Turkeyfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/zebra_turkeyfish.png", source: "Sunflower Land" },
      "Starlight Tuna": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/starlight_tuna.png", source: "Sunflower Land" },
      "Twilight Anglerfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/twilight_anglerfish.png", source: "Sunflower Land" },
      "Gilded Swordfish": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/gilded_swordfish.png", source: "Sunflower Land" },
      "Radiant Ray": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/radiant_ray.png", source: "Sunflower Land" },
      "Phantom Barracuda": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/phantom_barracuda.png", source: "Sunflower Land" },
      "Macropinna": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/sfts/macropinna.webp", source: "Sunflower Land" },
      "Betta": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/sfts/betta.webp", source: "Sunflower Land" },
      "Manatee": { url: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/sfts/manatee.webp", source: "Sunflower Land" }
    },
    additionalSprites: {
      "Battle Fish": {
        url: "https://primerascripto.com/sprites/items/battle_fish.png",
        fallback: "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/fish/battle_fish.webp",
        source: "PrimerasCrypto"
      }
    },
    additionalFish: ["Battle Fish"],
    marineMarvels: [
      "Starlight Tuna","Twilight Anglerfish","Gilded Swordfish","Radiant Ray",
      "Phantom Barracuda","Macropinna","Betta","Manatee"
    ],
    parity: {
      counts:{fish:63,codex:8,guaranteed:38,fishMarket:4,crustaceans:16,maps:18,boosts:10,fishXP:38},
      codex:[
        {name:"Novice Angler",reward:"Sunflower Rod",effect:"+10% de probabilidad de +1 pez",goal:"Pescar todos los peces básicos"},
        {name:"Advanced Angler",reward:"Fishing Hat",goal:"Pescar todos los peces avanzados"},
        {name:"Expert Angler",reward:"Angler Waders",effect:"+10 carretes diarios",goal:"Pescar todos los peces expertos"},
        {name:"Fish Encyclopedia",reward:"Bucket O' Worms",goal:"Completar el Codex de peces"},
        {name:"Master Angler",reward:"Trident",goal:"Completar los objetivos de pesca"},
        {name:"Marine Marvel Master",reward:"Luminous Anglerfish Topper",effect:"+50% XP de peces",goal:"Completar las maravillas marinas"},
        {name:"Deep Sea Diver",reward:"Deep Sea Helm",effect:"+100% probabilidad de piezas de mapa",goal:"Completar objetivos de aguas profundas"},
        {name:"Marine Biologist",reward:"Radiant Dumbo",goal:"Completar la colección marina"}
      ],
      guaranteed:[
        {bait:"Earthworm",chum:"Carrot ×10",fish:"Anchovy"},
        {bait:"Earthworm",chum:"Egg ×5",fish:"Anchovy"},
        {bait:"Grub",chum:"Orange ×3",fish:"Tuna"},
        {bait:"Grub",chum:"Wild Mushroom ×1",fish:"Tuna"},
        {bait:"Fish Flake",fish:"Anchovy; Butterflyfish; Halibut; Blowfish; Porgy; Clownfish; Sea Bass; Sea Horse; Muskellunge; Horse Mackerel; Squid; Moray Eel; Olive Flounder; Tilapia; Napoleanfish; Surgeonfish; Zebra Turkeyfish; Walleye; Angelfish; Ray"},
        {bait:"Fish Stick",fish:"Rock Blackfish; Hammerhead shark; Tuna; Mahi Mahi; Blue Marlin; Weakfish; Oarfish; Football fish; Sunfish; Cobia"},
        {bait:"Crab Stick",fish:"Barred Knifejaw; Whale Shark; White Shark; Parrotfish"},
        {bait:"Fish Oil",fish:"Barred Knifejaw; Trout; Coelacanth; Saw Shark"}
      ],
      fishMarket:[
        {name:"Fish Flake",hours:1,always:[["Anchovy",4]],seasonal:{Primavera:[["Porgy",2],["Sea Bass",2]],Verano:[["Butterflyfish",2],["Sea Horse",2]],Otoño:[["Halibut",2],["Muskellunge",2]],Invierno:[["Blowfish",2],["Clownfish",2]]},selectable:20},
        {name:"Fish Stick",hours:2,always:[["Red Snapper",6]],seasonal:{Primavera:[["Olive Flounder",2],["Zebra Turkeyfish",2]],Verano:[["Surgeonfish",2],["Tilapia",2]],Otoño:[["Moray Eel",2],["Napoleanfish",2]],Invierno:[["Walleye",2],["Angelfish",2]]},selectable:10},
        {name:"Crab Stick",hours:4,always:[["Crab",1]],seasonal:{Primavera:[["Blue Crab",1],["Hermit Crab",1],["Sea Slug",1]],Verano:[["Mussel",1],["Isopod",1],["Sea Snail",1]],Otoño:[["Shrimp",1],["Lobster",1],["Barnacle",1]],Invierno:[["Oyster",1],["Isopod",1],["Garden Eel",1]]},selectable:4},
        {name:"Fish Oil",hours:16,always:[["Tuna",8]],seasonal:{Primavera:[["Weakfish",2],["Oarfish",2]],Verano:[["Cobia",2],["Sunfish",2]],Otoño:[["Mahi Mahi",4],["Crab",2]],Invierno:[["Blue Marlin",2],["Football fish",2]]},selectable:4}
      ],
      crustaceans:[
        {name:"Anemone",pot:"Crab Pot",chum:["Fish Oil ×2","Crab Stick ×2"]},
        {name:"Barnacle",pot:"Mariner Pot",chum:["Sin chum"]},
        {name:"Blue Crab",pot:"Crab Pot",chum:["Heart leaf ×3","Ribbon ×3"]},
        {name:"Garden Eel",pot:"Mariner Pot",chum:["Dewberry ×3","Duskberry ×3"]},
        {name:"Hermit Crab",pot:"Crab Pot",chum:["Grape ×5","Rice ×5"]},
        {name:"Horseshoe Crab",pot:"Mariner Pot",chum:["Crab Stick ×2"]},
        {name:"Isopod",pot:"Crab Pot",chum:["Sin chum"]},
        {name:"Lobster",pot:"Crab Pot",chum:["Chum de temporada"]},
        {name:"Mussel",pot:"Crab Pot",chum:["Moonfur ×1"]},
        {name:"Octopus",pot:"Mariner Pot",chum:["Moonfur ×1"]},
        {name:"Oyster",pot:"Crab Pot",chum:["Chum de temporada"]},
        {name:"Sea Grapes",pot:"Mariner Pot",chum:["Lunara ×3"]},
        {name:"Sea Slug",pot:"Crab Pot",chum:["Crimstone ×2"]},
        {name:"Sea Snail",pot:"Mariner Pot",chum:["Chewed Bone ×3","Ruffroot ×3"]},
        {name:"Sea Urchin",pot:"Mariner Pot",chum:["Fish Stick ×2"]},
        {name:"Shrimp",pot:"Crab Pot",chum:["Chum de temporada"]}
      ],
      pots:[{name:"Crab Pot",hours:4,level:18,coins:250,materials:["Feather ×5","Wool ×3"]},{name:"Mariner Pot",hours:8,level:24,coins:500,materials:["Feather ×10","Merino Wool ×10"]}],
      maps:[
        {name:"Starlight Tuna",status:"Permanente",drops:[["Horse Mackerel",36],["Halibut",2.5]]},
        {name:"Twilight Anglerfish",status:"Permanente",drops:[["Parrotfish",21],["Clownfish",2.5]]},
        {name:"Gilded Swordfish",status:"Permanente",drops:[["White Shark",30],["Rock Blackfish",5]]},
        {name:"Radiant Ray",status:"Permanente",drops:[["Hammerhead shark",5],["Trout",2]]},
        {name:"Phantom Barracuda",status:"Permanente",drops:[["Squid",5],["Mahi Mahi",0.18]]},
        {name:"Macropinna",status:"Permanente",drops:[["Coelacanth",1],["Moray Eel",1.5]]},
        {name:"Betta",status:"Permanente",drops:[["Blowfish",1],["Muskellunge",2],["Zebra Turkeyfish",1]]},
        {name:"Manatee",status:"Permanente",drops:[["Sea Bass",0.2],["Whale Shark",0.4]]},
        {name:"Super Star",status:"Capítulo pasado · Paw Prints",drops:[["Whale Shark",10],["Red Snapper",1]]},
        {name:"Giant Isopod",status:"Capítulo pasado · Crabs and Traps",drops:[["Oarfish",3],["Anchovy",0.8]]},
        {name:"Nautilus",status:"Capítulo pasado · Crabs and Traps",drops:[["Sea Horse",1],["Tuna",0.2]]},
        {name:"Dollocaris",status:"Capítulo pasado · Crabs and Traps",drops:[["Sunfish",0.5],["Football fish",0.5]]},
        {name:"Crystal Shrimp",status:"Capítulo pasado · Salt Awakening",drops:[["Sea Bass",3],["Tuna",0.8]]},
        {name:"Deep Sea Slug",status:"Capítulo pasado · Salt Awakening",drops:[["Barred Knifejaw",1],["Surgeonfish",0.1]]},
        {name:"Deep Sea Pig",status:"Capítulo pasado · Salt Awakening",drops:[["Sunfish",0.5],["Coelacanth",0.5]]},
        {name:"Crocodile",status:"Capítulo pasado · Ascension Age",drops:[["Moray Eel",1.5],["Red Snapper",0.5]]},
        {name:"Dumbo Octopus",status:"Capítulo pasado · Ascension Age",drops:[["Olive Flounder",0.5],["Napoleanfish",0.5]]},
        {name:"Seahorse Dad",status:"Capítulo pasado · Ascension Age",drops:[["Porgy",1],["Angelfish",0.1]]}
      ],
      mapBoosts:["Luna llena +100%","Deep Sea Helm +100%","Navigation Table +100%","Guardian de temporada +100%"],
      dailyRolls:[
        {name:"Angler Waders",amount:10,type:"Ropa"},
        {name:"Reelmaster's Chair",amount:5,type:"Coleccionable"},
        {name:"Nautilus",amount:5,type:"Marine marvel"},
        {name:"Deep Sea Slug",amount:5,type:"Marine marvel"},
        {name:"Otty the Otter",amount:5,type:"Coleccionable"},
        {name:"Saw Fish",amount:5,type:"Ropa"},
        {name:"Fisherman's 5 Fold",amount:"5/7/10",type:"Habilidad"},
        {name:"Fisherman's 10 Fold",amount:"10/18/25",type:"Habilidad"},
        {name:"More With Less",amount:"10/30/50",type:"Habilidad"},
        {name:"VIP Access",amount:5,type:"VIP"}
      ],
      xpBoosts:[
        {name:"Golden Spatula",value:10,kind:"all"},
        {name:"Blossombeard",value:10,kind:"all"},
        {name:"Luminous Anglerfish Topper",value:50,kind:"fish"},
        {name:"Pan",value:25,kind:"all"},
        {name:"Observatory",value:5,kind:"all"},
        {name:"Skill Shrimpy",value:20,kind:"fish"},
        {name:"VIP Access",value:10,kind:"all"}
      ],
      fishTypes:{
        "Anchovy":"Básico","Blowfish":"Básico","Butterflyfish":"Básico","Clownfish":"Básico","Halibut":"Básico","Horse Mackerel":"Básico","Muskellunge":"Básico","Porgy":"Básico","Sea Bass":"Básico","Sea Horse":"Básico","Squid":"Básico",
        "Angelfish":"Avanzado","Barred Knifejaw":"Avanzado","Hammerhead shark":"Avanzado","Moray Eel":"Avanzado","Napoleanfish":"Avanzado","Olive Flounder":"Avanzado","Ray":"Avanzado","Red Snapper":"Avanzado","Rock Blackfish":"Avanzado","Surgeonfish":"Avanzado","Tilapia":"Avanzado","Walleye":"Avanzado","Zebra Turkeyfish":"Avanzado",
        "Blue Marlin":"Experto","Cobia":"Experto","Coelacanth":"Experto","Football fish":"Experto","Mahi Mahi":"Experto","Oarfish":"Experto","Parrotfish":"Experto","Saw Shark":"Experto","Sunfish":"Experto","Trout":"Experto","Tuna":"Experto","Weakfish":"Experto","Whale Shark":"Experto","White Shark":"Experto"
      },
      pastFish:[
        {name:"Battle Fish",baits:["Earthworm","Grub","Fishing Lure"],type:"Capítulos pasados",mapRequired:false},
        {name:"Crimson Carp",baits:["Grub","Fishing Lure"],type:"Capítulos pasados",mapRequired:false},
        {name:"Crocodile",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Crystal Shrimp",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Deep Sea Pig",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Deep Sea Slug",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Dollocaris",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Dumbo Octopus",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Giant Isopod",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Jellyfish",baits:["Grub","Red Wiggler","Fishing Lure"],type:"Capítulos pasados",mapRequired:false},
        {name:"Lemon Shark",baits:["Grub","Fishing Lure"],type:"Capítulos pasados",mapRequired:false},
        {name:"Longhorn Cowfish",baits:["Red Wiggler","Fishing Lure"],type:"Capítulos pasados",mapRequired:false},
        {name:"Nautilus",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Pink Dolphin",baits:["Grub","Red Wiggler","Fishing Lure"],type:"Capítulos pasados",mapRequired:false},
        {name:"Poseidon",baits:["Grub","Red Wiggler","Fishing Lure"],type:"Capítulos pasados",mapRequired:false},
        {name:"Seahorse Dad",baits:[],type:"Capítulos pasados",mapRequired:true},
        {name:"Super Star",baits:[],type:"Capítulos pasados",mapRequired:true}
      ],
      xpFish:[
        ["Anchovy",80,240,312,5],["Butterflyfish",110,330,429,7],["Blowfish",170,510,663,10],["Clownfish",210,840,1092,17],
        ["Sea Bass",140,420,546,8],["Sea Horse",240,960,1248,19],["Horse Mackerel",250,1000,1300,20],["Squid",250,1000,1300,20],
        ["Red Snapper",100,300,390,6],["Moray Eel",220,880,1144,18],["Olive Flounder",180,540,702,11],["Napoleanfish",180,540,702,11],
        ["Surgeonfish",210,840,1092,17],["Zebra Turkeyfish",220,880,1144,18],["Ray",430,2150,2795,43],["Hammerhead shark",750,3750,4875,75],
        ["Barred Knifejaw",580,2900,3770,58],["Tuna",200,600,780,12],["Mahi Mahi",200,600,780,12],["Blue Marlin",200,600,780,12],
        ["Oarfish",220,880,1144,18],["Football fish",200,600,780,12],["Sunfish",200,600,780,12],["Coelacanth",410,2050,2665,41],
        ["Whale Shark",1370,6850,8905,137],["Saw Shark",1920,9600,12480,192],["White Shark",2000,10000,13000,200],["Angelfish",250,1000,1300,20],
        ["Halibut",220,880,1144,18],["Parrotfish",440,2200,2860,44],["Porgy",250,1000,1300,20],["Muskellunge",250,1000,1300,20],
        ["Trout",330,1320,1716,26],["Walleye",210,840,1092,17],["Weakfish",210,840,1092,17],["Rock Blackfish",320,1280,1664,26],
        ["Cobia",310,1240,1612,25],["Tilapia",190,570,741,11]
      ],
      rankedXP:[{name:"Munching Mastery",values:[5,7.5,10]},{name:"Fishy Feast",values:[20,30,40],kind:"fish"}],
      factionPet:[10,20,30,50],
      notes:["El juego permite 20 lanzamientos diarios antes de sumar ropa, coleccionables y habilidades.","Luna llena, Deep Sea Helm, Navigation Table y Guardian de temporada añaden +100% cada uno a la probabilidad de piezas; se suman.","Las piezas de una maravilla que ya tienes dejan de caer.","Fish Market garantiza el pez elegido; la receta depende de la temporada.","Los peces no cotizan directamente en P2P: su coste se obtiene desde la ruta de pesca garantizada."]
    }

  };
  root.ALARMASFL_FISHING_MATH = {
    expectedMapAttempts({baseProbabilityPercent,pieces=9,activeBoosts=0}) {
      const probability=Number(baseProbabilityPercent),count=Number(pieces),boosts=Number(activeBoosts);
      if(!Number.isFinite(probability)||probability<=0||probability>100||!Number.isFinite(count)||count<=0||!Number.isInteger(count)||!Number.isFinite(boosts)||boosts<0||!Number.isInteger(boosts)) return null;
      // Probability bonuses increase the base rate, but a probability cannot exceed 100%.
      const effectiveProbability=Math.min(100,probability*(1+boosts));
      return {baseProbability:probability,activeBoosts:boosts,effectiveProbability,expectedAttempts:count*100/effectiveProbability};
    },
    expectedCost({baitCost,chumCost=0,attempts,probabilityPercent,fishPrice=null}) {
      if(baitCost===null||baitCost===undefined||baitCost==="") return null;
      const bait=Number(baitCost),chum=Number(chumCost),tries=Number(attempts),chance=Number(probabilityPercent);
      if(!Number.isFinite(bait)||bait<0||!Number.isFinite(chum)||chum<0||
         !Number.isFinite(tries)||tries<=0||!Number.isFinite(chance)||chance<=0||chance>100) return null;
      const costPerAttempt=bait+chum,totalCost=costPerAttempt*tries,expectedCatches=tries*chance/100;
      const costPerExpectedCatch=totalCost/expectedCatches;
      const price=fishPrice===null||fishPrice===""?null:Number(fishPrice);
      const gross=price!==null&&Number.isFinite(price)&&price>=0?expectedCatches*price:null;
      return {costPerAttempt,totalCost,expectedCatches,costPerExpectedCatch,fishPrice:price,
        expectedGross:gross,expectedNet:gross===null?null:gross-totalCost};
    }
  };
})(window);
