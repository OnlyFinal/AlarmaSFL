package com.onlyfinal.alarmasfl

/**
 * Fishing reference data transcribed from ChuckFresco's Sunflower Land Fishing Guide.
 * Source: https://chuckfresco.com/sfl/fishing
 *
 * This is a reference catalogue, not a catch-probability model. The guide lists
 * seasons, acceptable bait, liked items and a "market bait" field for each fish.
 */
data class FishingFish(
    val name: String,
    val seasons: List<String>,
    val baits: List<String>,
    val likes: List<String>,
    val marketBaits: List<String>
)

object FishingData {
    const val SOURCE_NAME = "ChuckFresco"
    const val SOURCE_URL = "https://chuckfresco.com/sfl/fishing"

    val seasons = listOf("Primavera", "Verano", "Otoño", "Invierno")
    val baits = listOf("Earthworm", "Grub", "Red Wiggler", "Fishing Lure")

    val fish = listOf(
        FishingFish("Anchovy", seasons, listOf("Earthworm"), listOf("Carrot", "Egg"), listOf("Fish Flake")),
        FishingFish("Angelfish", listOf("Verano", "Invierno"), listOf("Grub", "Fishing Lure"), listOf("Banana"), listOf("Fish Flake")),
        FishingFish("Barred Knifejaw", listOf("Primavera", "Verano"), listOf("Grub", "Fishing Lure"), listOf("Anchovy"), listOf("Fish Oil", "Crab Stick")),
        FishingFish("Blue Marlin", listOf("Verano", "Invierno"), listOf("Grub", "Red Wiggler", "Fishing Lure"), listOf("Wheat"), listOf("Fish Stick")),
        FishingFish("Blowfish", listOf("Invierno"), listOf("Earthworm"), listOf("Yam"), listOf("Fish Flake")),
        FishingFish("Butterflyfish", listOf("Verano", "Otoño"), listOf("Earthworm"), listOf("Sunflower"), listOf("Fish Flake")),
        FishingFish("Clownfish", listOf("Verano", "Invierno"), listOf("Earthworm"), listOf("Cabbage"), listOf("Fish Flake")),
        FishingFish("Cobia", listOf("Verano"), listOf("Red Wiggler"), listOf("Broccoli"), listOf("Fish Stick")),
        FishingFish("Coelacanth", listOf("Primavera", "Invierno"), listOf("Red Wiggler", "Fishing Lure"), listOf("Cabbage"), listOf("Fish Oil")),
        FishingFish("Football fish", listOf("Invierno"), listOf("Red Wiggler", "Fishing Lure"), listOf("Sunflower"), listOf("Fish Stick")),
        FishingFish("Halibut", listOf("Primavera", "Otoño"), listOf("Earthworm"), listOf("Anchovy"), listOf("Fish Flake")),
        FishingFish("Hammerhead shark", listOf("Verano", "Otoño"), listOf("Grub", "Fishing Lure"), listOf("Iron"), listOf("Fish Stick")),
        FishingFish("Horse Mackerel", listOf("Verano", "Invierno"), listOf("Earthworm"), listOf("Blueberry"), listOf("Fish Flake")),
        FishingFish("Mahi Mahi", listOf("Verano", "Otoño"), listOf("Grub", "Red Wiggler", "Fishing Lure"), listOf("Corn"), listOf("Fish Stick")),
        FishingFish("Moray Eel", listOf("Verano", "Otoño"), listOf("Earthworm", "Grub", "Fishing Lure"), listOf("Gold"), listOf("Fish Flake")),
        FishingFish("Muskellunge", listOf("Otoño"), listOf("Earthworm"), listOf("Turnip"), listOf("Fish Flake")),
        FishingFish("Napoleanfish", listOf("Verano", "Otoño"), listOf("Grub", "Fishing Lure"), listOf("Carrot"), listOf("Fish Flake")),
        FishingFish("Oarfish", listOf("Primavera", "Invierno"), listOf("Red Wiggler", "Fishing Lure"), listOf("Kale"), listOf("Fish Stick")),
        FishingFish("Olive Flounder", listOf("Primavera", "Otoño"), listOf("Earthworm", "Grub", "Fishing Lure"), listOf("Rhubarb"), listOf("Fish Flake")),
        FishingFish("Parrotfish", listOf("Primavera", "Verano"), listOf("Red Wiggler", "Fishing Lure"), listOf("Seaweed"), listOf("Crab Stick")),
        FishingFish("Porgy", listOf("Primavera"), listOf("Earthworm"), listOf("Yam"), listOf("Fish Flake")),
        FishingFish("Ray", listOf("Primavera", "Verano"), listOf("Grub", "Fishing Lure"), listOf("Squid"), listOf("Fish Flake")),
        FishingFish("Red Snapper", seasons, listOf("Grub", "Red Wiggler", "Fishing Lure"), listOf("Apple", "Honey"), emptyList()),
        FishingFish("Rock Blackfish", listOf("Otoño"), listOf("Grub"), listOf("Onion"), listOf("Fish Stick")),
        FishingFish("Saw Shark", listOf("Primavera", "Verano"), listOf("Red Wiggler", "Fishing Lure"), listOf("Red Snapper", "Speed Chicken"), listOf("Fish Oil")),
        FishingFish("Sea Bass", listOf("Primavera", "Otoño"), listOf("Earthworm"), listOf("Anchovy"), listOf("Fish Flake")),
        FishingFish("Sea Horse", listOf("Primavera", "Verano"), listOf("Earthworm"), listOf("Seaweed"), listOf("Fish Flake")),
        FishingFish("Squid", listOf("Primavera", "Invierno"), listOf("Earthworm"), listOf("Eggplant", "Onion"), listOf("Fish Flake")),
        FishingFish("Sunfish", listOf("Verano", "Otoño"), listOf("Red Wiggler", "Fishing Lure"), listOf("Horse Mackerel"), listOf("Fish Stick")),
        FishingFish("Surgeonfish", listOf("Verano", "Otoño"), listOf("Grub", "Fishing Lure"), listOf("Orange"), listOf("Fish Flake")),
        FishingFish("Trout", listOf("Invierno"), listOf("Red Wiggler"), listOf("Pepper"), listOf("Fish Oil")),
        FishingFish("Tuna", seasons, listOf("Grub", "Red Wiggler", "Fishing Lure"), listOf("Orange", "Wild Mushroom"), listOf("Fish Stick")),
        FishingFish("Tilapia", listOf("Verano"), listOf("Grub"), listOf("Zucchini"), listOf("Fish Flake")),
        FishingFish("Walleye", listOf("Invierno"), listOf("Grub"), listOf("Broccoli"), listOf("Fish Flake")),
        FishingFish("Weakfish", listOf("Primavera"), listOf("Red Wiggler"), listOf("Artichoke"), listOf("Fish Stick")),
        FishingFish("Whale Shark", listOf("Verano", "Invierno"), listOf("Red Wiggler", "Fishing Lure"), listOf("Crab", "Fat Chicken"), listOf("Crab Stick")),
        FishingFish("White Shark", listOf("Verano", "Invierno"), listOf("Red Wiggler", "Fishing Lure"), listOf("Tuna"), listOf("Crab Stick")),
        FishingFish("Zebra Turkeyfish", listOf("Primavera", "Verano"), listOf("Grub", "Fishing Lure"), listOf("Beetroot", "Rhubarb"), listOf("Fish Flake"))
    )

    // The supplied guide names these special fish but does not include their map
    // sources, drop rates, seasons or catch recipes.
    val marineMarvels = listOf(
        "Starlight Tuna",
        "Twilight Anglerfish",
        "Gilded Swordfish",
        "Radiant Ray",
        "Phantom Barracuda",
        "Macropinna",
        "Betta",
        "Manatee"
    )
}