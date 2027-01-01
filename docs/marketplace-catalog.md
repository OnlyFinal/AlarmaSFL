# Alarma SFL — clasificación confirmada del mercado

La clasificación visible debe respetar las secciones de Sunflower Land que el usuario mostró:
- Los 71 nombres confirmados abajo son Resources y conservan exactamente sus subdivisiones.
- En el API oficial, Resources y otros objetos de la colección técnica `collectibles` comparten la misma colección. Por eso no se debe decidir Recursos/NFT únicamente con el prefijo técnico.
- Los nombres exactos incluidos en la lista de Recursos reciben su categoría confirmada.
- Otros nombres que aparezcan en el registro oficial `TRADE_LIMITS` pero no estén en los 71 confirmados quedan en `Sin clasificar`; no se les inventa una subcategoría.
- Los demás objetos de Marketplace en `collectibles`, y los de `wearables`, `buds`, `pets` y `economies`, se muestran como NFTs.
- Colecciones desconocidas o ausentes permanecen en `Sin clasificar`.

## Recursos confirmados

| Categoría | Cantidad | Objetos |
|---|---:|---|
| Cultivo | 23 | Sunflower, Potato, Rhubarb, Pumpkin, Zucchini, Carrot, Yam, Cabbage, Broccoli, Soybean, Beetroot, Pepper, Cauliflower, Parsnip, Eggplant, Corn, Onion, Radish, Wheat, Turnip, Kale, Artichoke, Barley |
| Fruta | 9 | Tomato, Lemon, Blueberry, Orange, Apple, Banana, Celestine, Lunara, Duskberry |
| Invernadero | 3 | Grape, Rice, Olive |
| Animal | 8 | Egg, Feather, Milk, Leather, Wool, Merino Wool, Pig Bristles, Truffle |
| Material | 7 | Wood, Stone, Iron, Gold, Crimstone, Salt, Obsidian |
| Otro | 21 | Honey, Goblin Emblem, Sunflorian Emblem, Bumpkin Emblem, Nightshade Emblem, Buffroot, Chewed Bone, Heart Leaf, Frost Pebble, Wild Grass, Ribbon, Dewberry, Moonfur, Capsule Bait, Umbrella Bait, Crimson Baitfish, Green Beetle, Blue Beetle, Pink Beetle, Amber Beetle, CluckCoin |
| **Total** | **71** | |

## Reglas de implementación

- Matching exacto tras normalizar mayúsculas, espacios y diacríticos; no usar clasificación semántica ni fuzzy matching.
- Los nombres canónicos oficiales pueden diferir ligeramente en formato: Buffroot se encuentra como Ruffroot y Heart Leaf como Heart leaf.
- Mantener la clave de Marketplace original para evitar combinar historial o alarmas de objetos distintos con nombres repetidos.
- No quitar un objeto de Resources por parecer pez, flor, decoración, cebo, animal u otra clase.
- El sincronizador obtiene `KNOWN_IDS`, `ITEM_IDS` y `TRADE_LIMITS` del repositorio oficial. La lista de `TRADE_LIMITS` solo es un detector para conservar recursos comerciables nuevos en `Sin clasificar`; no cambia las 71 subdivisiones aprobadas.
