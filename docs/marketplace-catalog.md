# Alarma SFL — clasificación confirmada del mercado

La categoría principal se determina por la colección de Marketplace que aparece en las capturas:
- `resources` se presenta como Recursos.
- `collectibles`, `wearables` y `utility` se presentan como NFTs (sección Power ups).

La subdivisión de Recursos es exactamente la que indicó el usuario. No se debe inferir por el nombre o aspecto del objeto.

| Categoría | Cantidad | Objetos |
|---|---:|---|
| Cultivo | 23 | Sunflower, Potato, Rhubarb, Pumpkin, Zucchini, Carrot, Yam, Cabbage, Broccoli, Soybean, Beetroot, Pepper, Cauliflower, Parsnip, Eggplant, Corn, Onion, Radish, Wheat, Turnip, Kale, Artichoke, Barley |
| Fruta | 9 | Tomato, Lemon, Blueberry, Orange, Apple, Banana, Celestine, Lunara, Duskberry |
| Invernadero | 3 | Grape, Rice, Olive |
| Animal | 8 | Egg, Feather, Milk, Leather, Wool, Merino Wool, Pig Bristles, Truffle |
| Material | 7 | Wood, Stone, Iron, Gold, Crimstone, Salt, Obsidian |
| Otro | 21 | Honey, Goblin Emblem, Sunflorian Emblem, Bumpkin Emblem, Nightshade Emblem, Buffroot, Chewed Bone, Heart Leaf, Frost Pebble, Wild Grass, Ribbon, Dewberry, Moonfur, Capsule Bait, Umbrella Bait, Crimson Baitfish, Green Beetle, Blue Beetle, Pink Beetle, Amber Beetle, CluckCoin |
| **Total** | **71** | |

Implementation rules:
- Names are normalized only for exact matching (case/spacing/diacritics); no fuzzy or semantic classifier is used.
- A `resources` item matching this list gets the exact user-assigned subcategory.
- A resource not present in the confirmed 71-name list is shown under `Sin clasificar`; it is not silently assigned to `Otro`.
- Objects in the Power ups collections remain NFTs regardless of whether their artwork/name resembles an animal or pet.
- Unknown collections are shown under `Sin clasificar`, not guessed as Resources or NFTs.
- The original item key is kept on every item to avoid mixing duplicate display names in price histories.
- No object from Resources is removed because its name suggests a fish, flower, decoration, bait, animal or another item type.
