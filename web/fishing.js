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
    // Exact sprite URLs supplied by the user. Only verified fish/name matches are mapped.
    sprites: {
      "Anchovy": {
        url: "https://chuckfresco.com/assets/sunflower-land/fishing/imgi_11_Anchovy.png",
        source: "ChuckFresco"
      },
      "Angelfish": {
        url: "https://chuckfresco.com/assets/sunflower-land/fishing/imgi_96_Angelfish.png",
        source: "ChuckFresco"
      },
      "Barred Knifejaw": {
        url: "https://primerascripto.com/sprites/items/barred_knifejaw.png",
        source: "PrimerasCripto"
      }
    },
    // Additional item sprite supplied as a source reference; not silently added to
    // the 38-species fishing catalogue because the supplied guide does not list it.
    additionalSprites: {
      "Battle Fish": {
        url: "https://primerascripto.com/sprites/items/battle_fish.png",
        source: "PrimerasCripto"
      }
    },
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
