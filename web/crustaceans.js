/* Reference catalogue transcribed from the public SFL Farmhand guide.
 * Guide updated 2026-12-09; price lookups are always live P2P values from AlarmaSFL.
 */
(function(root){
 "use strict";
 root.ALARMASFL_CRUSTACEANS={
  source:"SFL Farmhand / game constants",
  sourceUrl:"https://sflfarmhand.com/guias/crustaceos",
  updatedAt:"9 de diciembre de 2026",
  traps:[
   {name:"Crab Pot",priceCoins:250,level:18,durationHours:4,stock:15,ingredients:{Feather:5,Wool:3}},
   {name:"Mariner Pot",priceCoins:500,level:24,durationHours:8,stock:10,ingredients:{Feather:10,"Merino Wool":10}}
  ],
  entries:[
   {name:"Isopod",trap:"Crab Pot",chums:[{ingredients:{}}],usedIn:["Crab Stick"]},
   {name:"Blue Crab",trap:"Crab Pot",chums:[{ingredients:{"Heart leaf":3}},{ingredients:{Ribbon:3}}],usedIn:["Crab Stick"]},
   {name:"Lobster",trap:"Crab Pot",chums:[{ingredients:{"Wild Grass":3}},{ingredients:{"Frost Pebble":3}}],usedIn:["Crab Stick"]},
   {name:"Hermit Crab",trap:"Crab Pot",chums:[{ingredients:{Grape:5}},{ingredients:{Rice:5}}],usedIn:["Crab Stick"]},
   {name:"Shrimp",trap:"Crab Pot",chums:[{ingredients:{Crimstone:2}}],usedIn:["Crab Stick"]},
   {name:"Mussel",trap:"Crab Pot",chums:[{ingredients:{Moonfur:1}}],usedIn:["Crab Stick"]},
   {name:"Oyster",trap:"Crab Pot",chums:[{ingredients:{"Fish Stick":2}}],usedIn:["Crab Stick"]},
   {name:"Anemone",trap:"Crab Pot",chums:[{ingredients:{"Fish Oil":2}},{ingredients:{"Crab Stick":2}}],usedIn:[]},
   {name:"Barnacle",trap:"Mariner Pot",chums:[{ingredients:{}}],usedIn:["Crab Stick"]},
   {name:"Sea Slug",trap:"Mariner Pot",chums:[{ingredients:{Crimstone:2}}],usedIn:["Crab Stick"]},
   {name:"Sea Snail",trap:"Mariner Pot",chums:[{ingredients:{"Chewed Bone":3}},{ingredients:{Ruffroot:3}}],usedIn:["Crab Stick"]},
   {name:"Garden Eel",trap:"Mariner Pot",chums:[{ingredients:{Dewberry:3}},{ingredients:{Duskberry:3}}],usedIn:["Crab Stick"]},
   {name:"Sea Grapes",trap:"Mariner Pot",chums:[{ingredients:{Lunara:3}}],usedIn:[]},
   {name:"Octopus",trap:"Mariner Pot",chums:[{ingredients:{Moonfur:1}}],usedIn:[]},
   {name:"Sea Urchin",trap:"Mariner Pot",chums:[{ingredients:{"Fish Stick":2}}],usedIn:[]},
   {name:"Horseshoe Crab",trap:"Mariner Pot",chums:[{ingredients:{"Crab Stick":2}}],usedIn:[]}
  ],
  processing:{
   timeSeconds:{"Fish Flake":3600,"Fish Stick":7200,"Crab Stick":14400,"Fish Oil":57600},
   recipes:{
    "Fish Flake":{base:{Anchovy:4},seasons:{
     spring:{Porgy:2,"Sea Bass":2},summer:{Butterflyfish:2,"Sea Horse":2},
     autumn:{Halibut:2,Muskellunge:2},winter:{Blowfish:2,Clownfish:2}
    }},
    "Fish Stick":{base:{"Red Snapper":6},seasons:{
     spring:{"Olive Flounder":2,"Zebra Turkeyfish":2},summer:{Surgeonfish:2,Tilapia:2},
     autumn:{"Moray Eel":2,Napoleanfish:2},winter:{Walleye:2,Angelfish:2}
    }},
    "Fish Oil":{base:{Tuna:8},seasons:{
     spring:{Weakfish:2,Oarfish:2},summer:{Cobia:2,Sunfish:2},
     autumn:{"Mahi Mahi":4,Crab:2},winter:{"Blue Marlin":2,"Football fish":2}
    }},
    "Crab Stick":{base:{Crab:1},seasons:{
     spring:{"Blue Crab":1,"Hermit Crab":1,"Sea Slug":1},summer:{Mussel:1,Isopod:1,"Sea Snail":1},
     autumn:{Shrimp:1,Lobster:1,Barnacle:1},winter:{Oyster:1,Isopod:1,"Garden Eel":1}
    }}
   }
  },
  chumAmounts:{
   Gold:1,"Wild Mushroom":1,Honey:1,Iron:5,Stone:5,Egg:5,Sunflower:50,Potato:20,Yam:20,Rhubarb:20,Pumpkin:20,
   Carrot:10,Cabbage:10,Broccoli:10,Pepper:10,Beetroot:10,Onion:5,Cauliflower:5,Parsnip:5,Eggplant:5,Corn:5,
   Radish:5,Turnip:5,Wheat:5,Kale:5,Barley:3,Artichoke:3,Blueberry:3,Orange:3,Apple:3,Banana:3,Seaweed:1,
   Crab:2,Anchovy:1,"Red Snapper":1,Tuna:1,Squid:1,Wood:5,"Red Pansy":1,"Fat Chicken":3,"Rich Chicken":3,
   "Speed Chicken":3,"Horse Mackerel":1,Sunfish:1,"Zebra Turkeyfish":1,Zucchini:20,Weed:3,Acorn:3
  },
  crustaceanChumAmounts:{
   "Heart leaf":3,Ribbon:3,"Wild Grass":3,"Frost Pebble":3,Grape:5,Rice:5,Crimstone:2,Moonfur:1,
   "Fish Stick":2,"Fish Oil":2,"Crab Stick":2,"Chewed Bone":3,Ruffroot:3,Dewberry:3,Duskberry:3,Lunara:3
  },
  mapPieceTriggers:{
   base:[
    {fish:"Halibut",marvel:"Starlight Tuna",odds:0.025},
    {fish:"Horse Mackerel",marvel:"Starlight Tuna",odds:0.36},
    {fish:"Clownfish",marvel:"Twilight Anglerfish",odds:0.025},
    {fish:"Parrotfish",marvel:"Twilight Anglerfish",odds:0.21},
    {fish:"Rock Blackfish",marvel:"Gilded Swordfish",odds:0.05},
    {fish:"White Shark",marvel:"Gilded Swordfish",odds:0.3},
    {fish:"Trout",marvel:"Radiant Ray",odds:0.02},
    {fish:"Hammerhead shark",marvel:"Radiant Ray",odds:0.05},
    {fish:"Mahi Mahi",marvel:"Phantom Barracuda",odds:0.0018},
    {fish:"Squid",marvel:"Phantom Barracuda",odds:0.05}
   ],
   chapters:{
    "Paw Prints":[{fish:"Red Snapper",marvel:"Super Star",odds:0.01},{fish:"Whale Shark",marvel:"Super Star",odds:0.1}],
    "Crabs and Traps":[
     {fish:"Anchovy",marvel:"Giant Isopod",odds:0.008},{fish:"Oarfish",marvel:"Giant Isopod",odds:0.03},
     {fish:"Sea Horse",marvel:"Nautilus",odds:0.01},{fish:"Tuna",marvel:"Nautilus",odds:0.002},
     {fish:"Sunfish",marvel:"Dollocaris",odds:0.005},{fish:"Football fish",marvel:"Dollocaris",odds:0.005}
    ],
    "Salt Awakening":[
     {fish:"Tuna",marvel:"Crystal Shrimp",odds:0.008},{fish:"Sea Bass",marvel:"Crystal Shrimp",odds:0.03},
     {fish:"Surgeonfish",marvel:"Deep Sea Slug",odds:0.001},{fish:"Barred Knifejaw",marvel:"Deep Sea Slug",odds:0.01},
     {fish:"Sunfish",marvel:"Deep Sea Pig",odds:0.005},{fish:"Coelacanth",marvel:"Deep Sea Pig",odds:0.005}
    ],
    "Ascension Age":[
     {fish:"Red Snapper",marvel:"Crocodile",odds:0.005},{fish:"Moray Eel",marvel:"Crocodile",odds:0.015},
     {fish:"Olive Flounder",marvel:"Dumbo Octopus",odds:0.005},{fish:"Napoleanfish",marvel:"Dumbo Octopus",odds:0.005},
     {fish:"Angelfish",marvel:"Seahorse Dad",odds:0.001},{fish:"Porgy",marvel:"Seahorse Dad",odds:0.01}
    ],
    "Cave Dwellers":[
     {fish:"Moray Eel",marvel:"Macropinna",odds:0.015},{fish:"Coelacanth",marvel:"Macropinna",odds:0.01},
     {fish:"Zebra Turkeyfish",marvel:"Betta",odds:0.01},{fish:"Muskellunge",marvel:"Betta",odds:0.02},
     {fish:"Blowfish",marvel:"Betta",odds:0.01},{fish:"Whale Shark",marvel:"Manatee",odds:0.01},
     {fish:"Sea Bass",marvel:"Manatee",odds:0.002}
    ]
   }
  },
  officialSourceCommit:"7fb628b40772ec97814362f22766eca3a9ef62ce"
 };
})(window);
