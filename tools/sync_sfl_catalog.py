#!/usr/bin/env python3
"""Refresh Alarma SFL's numeric catalog from the public Sunflower Land source.

Only names and numeric identifiers are copied into the APK. Artwork is not
bundled: image URLs are resolved at runtime and downloaded on demand.
"""
from __future__ import annotations

import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "app" / "src" / "main" / "assets" / "sfl_official_catalog.json"
BASE = "https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/"
SOURCES = {
    "inventory": "src/features/game/types/index.ts",
    "bumpkinWearables": "src/features/game/types/bumpkin.ts",
    "tradeResources": "src/features/game/actions/tradeLimits.ts",
}

CATEGORIES = {
    "Cultivo": [
        "Sunflower", "Potato", "Rhubarb", "Pumpkin", "Zucchini", "Carrot",
        "Yam", "Cabbage", "Broccoli", "Soybean", "Beetroot", "Pepper",
        "Cauliflower", "Parsnip", "Eggplant", "Corn", "Onion", "Radish",
        "Wheat", "Turnip", "Kale", "Artichoke", "Barley",
    ],
    "Fruta": [
        "Tomato", "Lemon", "Blueberry", "Orange", "Apple", "Banana",
        "Celestine", "Lunara", "Duskberry",
    ],
    "Invernadero": ["Grape", "Rice", "Olive"],
    "Animal": [
        "Egg", "Feather", "Milk", "Leather", "Wool", "Merino Wool",
        "Pig Bristles", "Truffle",
    ],
    "Material": ["Wood", "Stone", "Iron", "Gold", "Crimstone", "Salt", "Obsidian"],
    "Otro": [
        "Honey", "Goblin Emblem", "Sunflorian Emblem", "Bumpkin Emblem",
        "Nightshade Emblem", "Buffroot", "Chewed Bone", "Heart Leaf",
        "Frost Pebble", "Wild Grass", "Ribbon", "Dewberry", "Moonfur",
        "Capsule Bait", "Umbrella Bait", "Crimson Baitfish", "Green Beetle",
        "Blue Beetle", "Pink Beetle", "Amber Beetle", "CluckCoin",
    ],
}
ALIASES = {"Buffroot": "Ruffroot", "Heart Leaf": "Heart leaf"}
BUMPKIN_SLOTS = [
    "background", "body", "hair", "shirt", "pants", "shoes", "tool", "hat",
    "necklace", "secondaryTool", "coat", "onesie", "suit", "wings", "dress",
    "beard", "aura", "eyes", "mouth",
]


def fetch(path: str) -> str:
    request = urllib.request.Request(
        BASE + path,
        headers={"User-Agent": "AlarmaSFL-catalog-sync/1.0", "Accept": "text/plain"},
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        return response.read().decode("utf-8")


def extract_object(source: str, declaration: str, minimum_items: int = 100) -> dict[str, int]:
    match = re.search(
        rf"export const {declaration}:[\s\S]*?=\s*\{{([\s\S]*?)\n\}};",
        source,
    )
    if not match:
        raise ValueError(f"No se encontró {declaration} en el código oficial")
    body = match.group(1)
    pairs: dict[str, int] = {}
    pattern = re.compile(
        r'^\s*"((?:[^"\\]|\\.)+)"\s*:\s*(\d+)\s*,?'
        r"|^\s*([A-Za-z][A-Za-z0-9 _&.'’()\-]*)\s*:\s*(\d+)\s*,?",
        re.MULTILINE,
    )
    for item in pattern.finditer(body):
        name = (item.group(1) or item.group(3)).strip()
        value = int(item.group(2) or item.group(4))
        pairs[name] = value
    if len(pairs) < minimum_items:
        raise ValueError(f"Catálogo {declaration} incompleto: {len(pairs)} entradas")
    return pairs


def normalize(value: str) -> str:
    import unicodedata
    value = unicodedata.normalize("NFKD", value).lower()
    return "".join(char for char in value if char.isalnum())


def build_catalog() -> dict:
    inventory_source = fetch(SOURCES["inventory"])
    bumpkin_source = fetch(SOURCES["bumpkinWearables"])
    trade_limits_source = fetch(SOURCES["tradeResources"])
    inventory = extract_object(inventory_source, "KNOWN_IDS")
    wearables = extract_object(bumpkin_source, "ITEM_IDS")
    trade_resources = extract_object(trade_limits_source, "TRADE_LIMITS", minimum_items=50)

    inventory_by_normalized = {normalize(name): item_id for name, item_id in inventory.items()}
    resources = {}
    for category, names in CATEGORIES.items():
        for display_name in names:
            canonical = ALIASES.get(display_name, display_name)
            resources[display_name] = {
                "category": category,
                "officialName": canonical,
                "inventoryId": inventory.get(canonical)
                or inventory_by_normalized.get(normalize(canonical)),
            }

    expected = sum(len(values) for values in CATEGORIES.values())
    if len(resources) != expected:
        raise ValueError("La clasificación confirmada de recursos está incompleta")

    return {
        "schemaVersion": 1,
        "generatedFrom": {
            "repository": "sunflower-land/sunflower-land",
            "files": SOURCES,
            "syncDate": __import__("datetime").date.today().isoformat(),
        },
        "inventory": inventory,
        "bumpkinWearables": wearables,
        "tradeResources": list(trade_resources.keys()),
        "resourceCategories": resources,
        "bumpkinSlots": BUMPKIN_SLOTS,
        "imageTemplates": {
            "erc1155": "https://sunflower-land.com/play/erc1155/images/{id}.webp",
            "wearable": "https://sunflower-land.com/src/assets/wearables/{id}.webp",
            "bud": "https://buds.sunflower-land.com/small-nfts/{id}.webp",
            "pet": "https://pets.sunflower-land.com/marketplace/{id}_animated.webp",
            "bumpkin": "https://animations.sunflower-land.com/bumpkin_image/0_v1_{tokenUri}/100",
        },
    }


def main() -> None:
    try:
        catalog = build_catalog()
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(
            "Catálogo SFL actualizado: "
            f"{len(catalog['inventory'])} objetos, "
            f"{len(catalog['bumpkinWearables'])} piezas Bumpkin, "
            f"{len(catalog['resourceCategories'])} recursos clasificados."
        )
    except Exception as error:
        if OUTPUT.exists():
            print(f"No se pudo sincronizar el catálogo remoto; se conserva la copia incluida: {error}")
            return
        raise


if __name__ == "__main__":
    main()
