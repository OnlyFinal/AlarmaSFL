(function(){
const F=(name,seed,ingredients)=>({name,seed,ingredients});
const flowers=[
F("Red Cosmos","Sunpetal Seed",[["Yellow Daffodil",1],["Purple Lotus",1]]),
F("Yellow Cosmos","Sunpetal Seed",[["Yellow Pansy",1],["White Balloon Flower",1],["Red Carnation",1]]),
F("Purple Cosmos","Sunpetal Seed",[["Beetroot",10],["Eggplant",5],["Kale",5],["Blue Cosmos",1],["Blue Balloon Flower",1],["Celestial Frostbloom",1]]),
F("White Cosmos","Sunpetal Seed",[["Prism Petal",1],["Yellow Lotus",1]]),
F("Blue Cosmos","Sunpetal Seed",[["Cauliflower",5],["Parsnip",5],["Blueberry",3],["Purple Pansy",1],["White Lotus",1],["Blue Carnation",1]]),
F("Red Pansy","Sunpetal Seed",[["Radish",5],["Banana",3],["Red Cosmos",1],["Purple Daffodil",1],["Red Balloon Flower",1],["Red Lotus",1],["Primula Enigma",1]]),
F("Yellow Pansy","Sunpetal Seed",[["Sunflower",50],["Apple",3],["Red Pansy",1],["Red Daffodil",1],["Yellow Balloon Flower",1],["Yellow Carnation",1]]),
F("Purple Pansy","Sunpetal Seed",[["Blue Pansy",1],["Purple Balloon Flower",1],["Purple Carnation",1]]),
F("White Pansy","Sunpetal Seed",[["Yellow Cosmos",1]]),
F("Blue Pansy","Sunpetal Seed",[["Purple Cosmos",1],["White Pansy",1],["White Cosmos",1],["White Daffodil",1],["Blue Daffodil",1],["White Carnation",1]]),
F("Prism Petal","Sunpetal Seed",[["Blue Lotus",1]]),

F("Red Balloon Flower","Bloom Seed",[["Sunflower",50],["Beetroot",10],["Apple",3],["Banana",3],["Purple Pansy",1],["Red Pansy",1],["Red Daffodil",1],["Yellow Daffodil",1],["Purple Daffodil",1],["Yellow Carnation",1]]),
F("Yellow Balloon Flower","Bloom Seed",[["Yellow Lotus",1]]),
F("Purple Balloon Flower","Bloom Seed",[["Blue Carnation",1]]),
F("White Balloon Flower","Bloom Seed",[["White Cosmos",1],["Blue Daffodil",1],["White Daffodil",1],["White Balloon Flower",1]]),
F("Blue Balloon Flower","Bloom Seed",[["Cauliflower",5],["Parsnip",5],["Eggplant",5],["Kale",5],["Blue Pansy",1],["Blue Cosmos",1],["Purple Cosmos",1],["Blue Balloon Flower",1],["Celestial Frostbloom",1]]),
F("Celestial Frostbloom","Bloom Seed",[["White Pansy",1]]),
F("Red Daffodil","Bloom Seed",[["Yellow Pansy",1],["Yellow Balloon Flower",1],["Red Carnation",1],["Primula Enigma",1]]),
F("Yellow Daffodil","Bloom Seed",[["Red Cosmos",1],["White Carnation",1],["White Lotus",1]]),
F("Purple Daffodil","Bloom Seed",[["Radish",5],["Blueberry",3],["Red Balloon Flower",1],["Red Lotus",1],["Blue Lotus",1]]),
F("White Daffodil","Bloom Seed",[["Yellow Cosmos",1],["Prism Petal",1]]),
F("Blue Daffodil","Bloom Seed",[["Purple Balloon Flower",1],["Purple Carnation",1],["Purple Lotus",1]]),

F("Red Carnation","Lily Seed",[["Purple Pansy",1]]),
F("Yellow Carnation","Lily Seed",[["Sunflower",50],["Yellow Cosmos",1],["Red Lotus",1],["White Carnation",1]]),
F("Purple Carnation","Lily Seed",[["Eggplant",5],["Blueberry",3],["Apple",3],["Blue Cosmos",1],["Blue Balloon Flower",1],["Purple Lotus",1]]),
F("White Carnation","Lily Seed",[["Yellow Pansy",1],["White Cosmos",1],["Prism Petal",1],["Yellow Daffodil",1],["Celestial Frostbloom",1]]),
F("Blue Carnation","Lily Seed",[["Purple Daffodil",1],["White Balloon Flower",1],["Primula Enigma",1]]),
F("Red Lotus","Lily Seed",[["Beetroot",10],["Radish",5],["Purple Cosmos",1],["Red Balloon Flower",1],["Yellow Balloon Flower",1],["Purple Carnation",1],["Yellow Carnation",1],["Red Carnation",1]]),
F("Yellow Lotus","Lily Seed",[["Red Pansy",1],["Red Cosmos",1],["Red Daffodil",1],["Yellow Lotus",1]]),
F("Purple Lotus","Lily Seed",[["Blue Carnation",1]]),
F("White Lotus","Lily Seed",[["Cauliflower",5],["Parsnip",5],["Kale",5],["Banana",3],["White Pansy",1],["Blue Daffodil",1],["Blue Lotus",1],["White Lotus",1]]),
F("Blue Lotus","Lily Seed",[["Blue Pansy",1],["White Daffodil",1]]),
F("Primula Enigma","Lily Seed",[["Purple Balloon Flower",1]]),

F("Red Lavender","Lavender Seed",[["Pepper",15],["Artichoke",8],["Red Edelweiss",1],["Purple Edelweiss",1],["Red Lavender",1],["Purple Lavender",1],["Yellow Clover",1]]),
F("Yellow Lavender","Lavender Seed",[["Red Gladiolus",1],["Yellow Gladiolus",1],["White Gladiolus",1],["Yellow Lavender",1],["Red Clover",1]]),
F("Purple Lavender","Lavender Seed",[["Blue Lavender",1],["Purple Gladiolus",1]]),
F("White Lavender","Lavender Seed",[["Rhubarb",25],["Onion",10],["Barley",5],["Yellow Edelweiss",1],["Blue Gladiolus",1],["White Lavender",1]]),
F("Blue Lavender","Lavender Seed",[["White Edelweiss",1],["Blue Edelweiss",1],["Purple Clover",1],["White Clover",1],["Blue Clover",1]]),

F("Red Gladiolus","Gladiolus Seed",[["Yellow Edelweiss",1]]),
F("Yellow Gladiolus","Gladiolus Seed",[["Pepper",15],["Onion",10],["Barley",5],["Yellow Gladiolus",1],["White Gladiolus",1],["Red Lavender",1],["Yellow Lavender",1],["White Lavender",1],["Yellow Clover",1]]),
F("Purple Gladiolus","Gladiolus Seed",[["Artichoke",8],["Red Edelweiss",1],["Red Gladiolus",1],["Purple Gladiolus",1],["Red Clover",1],["Purple Clover",1]]),
F("White Gladiolus","Gladiolus Seed",[["White Edelweiss",1],["Blue Edelweiss",1],["Blue Gladiolus",1]]),
F("Blue Gladiolus","Gladiolus Seed",[["Rhubarb",25],["Purple Edelweiss",1],["Purple Lavender",1],["Blue Lavender",1],["White Clover",1],["Blue Clover",1]]),

F("Red Clover","Clover Seed",[["Red Edelweiss",1],["Purple Clover",1]]),
F("Yellow Clover","Clover Seed",[["Pepper",15],["Onion",10],["Barley",5],["Yellow Edelweiss",1],["Red Gladiolus",1],["Yellow Lavender",1],["White Lavender",1],["Yellow Clover",1]]),
F("Purple Clover","Clover Seed",[["Red Lavender",1],["Red Clover",1]]),
F("White Clover","Clover Seed",[["Blue Edelweiss",1],["Yellow Gladiolus",1],["Blue Lavender",1]]),
F("Blue Clover","Clover Seed",[["Rhubarb",25],["Artichoke",8],["Purple Edelweiss",1],["White Edelweiss",1],["Purple Gladiolus",1],["White Gladiolus",1],["Blue Gladiolus",1],["Purple Lavender",1],["White Clover",1],["Blue Clover",1]]),

F("Red Edelweiss","Edelweiss Seed",[["Artichoke",8],["Barley",5],["Yellow Edelweiss",1],["Yellow Lavender",1],["Purple Lavender",1],["Red Clover",1]]),
F("Yellow Edelweiss","Edelweiss Seed",[["Onion",10],["Red Edelweiss",1],["Yellow Gladiolus",1],["Red Lavender",1],["White Lavender",1]]),
F("Purple Edelweiss","Edelweiss Seed",[["Rhubarb",25],["Pepper",15],["Red Gladiolus",1],["Purple Gladiolus",1],["Blue Gladiolus",1],["Blue Lavender",1],["Blue Clover",1]]),
F("White Edelweiss","Edelweiss Seed",[["Blue Edelweiss",1],["Yellow Clover",1]]),
F("Blue Edelweiss","Edelweiss Seed",[["Purple Edelweiss",1],["White Edelweiss",1],["White Gladiolus",1],["Purple Clover",1],["White Clover",1]])
];
const seeds={
 "Sunpetal Seed":{coins:16,level:13,seconds:86400,seasons:["spring","summer","autumn","winter"]},
 "Bloom Seed":{coins:32,level:22,seconds:172800,seasons:["spring","summer","autumn","winter"]},
 "Lily Seed":{coins:48,level:27,seconds:432000,seasons:["spring","summer","autumn","winter"]},
 "Lavender Seed":{coins:96,level:35,seconds:259200,seasons:["spring"]},
 "Gladiolus Seed":{coins:96,level:35,seconds:259200,seasons:["summer"]},
 "Clover Seed":{coins:96,level:35,seconds:259200,seasons:["autumn"]},
 "Edelweiss Seed":{coins:96,level:35,seconds:259200,seasons:["winter"]}
};
const gifts={
 betty:{"Red Pansy":5,"Yellow Pansy":5,"Purple Pansy":5,"White Pansy":5,"Blue Pansy":5},
 "pumpkin' pete":{"Yellow Cosmos":6},
 blacksmith:{"Red Carnation":5},
 bert:{"Red Lotus":6,"Yellow Lotus":6,"Purple Lotus":6,"White Lotus":6,"Blue Lotus":6},
 finley:{"Red Daffodil":5,"Yellow Daffodil":5,"Purple Daffodil":5,"White Daffodil":5,"Blue Daffodil":5},
 raven:{"Purple Carnation":6,"Purple Lotus":5,"Purple Daffodil":4,"Purple Pansy":4,"Purple Cosmos":4,"Purple Balloon Flower":4,"Purple Gladiolus":3,"Purple Lavender":4,"Purple Clover":3,"Purple Edelweiss":4},
 "old salty":{"Blue Carnation":6,"Blue Lotus":5,"Blue Daffodil":4,"Blue Pansy":4,"Blue Balloon Flower":5,"Blue Cosmos":4,"Blue Gladiolus":4,"Blue Lavender":3,"Blue Clover":4,"Blue Edelweiss":3},
 miranda:{"Yellow Carnation":6,"Yellow Lotus":5,"Yellow Daffodil":4,"Yellow Pansy":4,"Yellow Balloon Flower":5,"Yellow Cosmos":6,"Yellow Gladiolus":4,"Yellow Lavender":4,"Yellow Clover":4,"Yellow Edelweiss":4},
 finn:{"White Cosmos":5,"Blue Cosmos":5},
 corale:{"Prism Petal":6},
 cornwell:{"Red Balloon Flower":5,"Yellow Balloon Flower":5,"Purple Balloon Flower":5,"White Balloon Flower":5,"Blue Balloon Flower":5},
 tywin:{"Primula Enigma":7,"Celestial Frostbloom":6},
 victoria:{"Primula Enigma":8},
 jester:{"Red Balloon Flower":6,"Red Carnation":6}
};
window.ALARMASFL_FLOWERS={version:1,updatedAt:"2026-12-09",seedOrder:["Sunpetal Seed","Bloom Seed","Lily Seed","Lavender Seed","Gladiolus Seed","Clover Seed","Edelweiss Seed"],seeds,flowers,giftBonuses:gifts};
})();