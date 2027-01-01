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
  ]
 };
})(window);
