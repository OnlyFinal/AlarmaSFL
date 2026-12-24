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
      {name:"Angelfish",seasons:["Verano","Invierno"],baits:["Grub","Fishing Lure"],likes:["Banana"],marketBaits:["Fish Flake"]},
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
      "Starlight Tuna",
      "Twilight Anglerfish",
      "Gilded Swordfish",
      "Radiant Ray",
      "Phantom Barracuda",
      "Macropinna",
      "Betta",
      "Manatee"
    ]
  };
})(window);
