package com.nawakai.fsw.data

import androidx.annotation.DrawableRes
import com.nawakai.fsw.R

enum class AppIconGroup(val id: String, val label: String, val labelEn: String) {
    FEATURED("featured", "Utama & Gradien Signature", "Featured & Signature Gradients"),
    SKY("sky", "Sky Collection", "Sky Collection"),
    SLATE("slate", "Slate Collection", "Slate Collection"),
    TWILIGHT("twilight", "Twilight Collection", "Twilight Collection"),
    ELAN("elan", "Elan & Unique Collection", "Elan & Unique Collection")
}

data class AppIconCatalogItem(
    val id: String,
    val name: String,
    val group: AppIconGroup,
    val hex: String? = null,
    @DrawableRes val resId: Int
)

object AppIconCatalog {
    val all: List<AppIconCatalogItem> = listOf(
        // Featured & Signature Gradients (6)
        AppIconCatalogItem("00_default_master_icon", "Default", AppIconGroup.FEATURED, null, R.drawable.ic_nawak_00_default_master_icon),
        AppIconCatalogItem("grad_01_sky_horizon", "Sky Horizon", AppIconGroup.FEATURED, null, R.drawable.ic_nawak_grad_01_sky_horizon),
        AppIconCatalogItem("grad_02_slate_chrome", "Slate Chrome", AppIconGroup.FEATURED, null, R.drawable.ic_nawak_grad_02_slate_chrome),
        AppIconCatalogItem("grad_03_twilight_iridescent", "Twilight Glow", AppIconGroup.FEATURED, null, R.drawable.ic_nawak_grad_03_twilight_iridescent),
        AppIconCatalogItem("grad_04_elan_velvet_gold", "Elan Velvet", AppIconGroup.FEATURED, null, R.drawable.ic_nawak_grad_04_elan_velvet_gold),
        AppIconCatalogItem("grad_05_unique_fae_opal", "Fae Opal", AppIconGroup.FEATURED, null, R.drawable.ic_nawak_grad_05_unique_fae_opal),

        // Sky Palette (7)
        AppIconCatalogItem("sky_01_abyss_04202e", "Abyss", AppIconGroup.SKY, "#04202E", R.drawable.ic_nawak_sky_01_abyss_04202e),
        AppIconCatalogItem("sky_02_deepocean_0a3c55", "Deep Ocean", AppIconGroup.SKY, "#0A3C55", R.drawable.ic_nawak_sky_02_deepocean_0a3c55),
        AppIconCatalogItem("sky_03_cerulean_0f5e83", "Cerulean", AppIconGroup.SKY, "#0F5E83", R.drawable.ic_nawak_sky_03_cerulean_0f5e83),
        AppIconCatalogItem("sky_04_azure_1786b4", "Azure", AppIconGroup.SKY, "#1786B4", R.drawable.ic_nawak_sky_04_azure_1786b4),
        AppIconCatalogItem("sky_05_aquabreeze_4fb3da", "Aqua Breeze", AppIconGroup.SKY, "#4FB3DA", R.drawable.ic_nawak_sky_05_aquabreeze_4fb3da),
        AppIconCatalogItem("sky_06_iceblue_98d5ee", "Ice Blue", AppIconGroup.SKY, "#98D5EE", R.drawable.ic_nawak_sky_06_iceblue_98d5ee),
        AppIconCatalogItem("sky_07_cloudmist_e1f2fa", "Cloud Mist", AppIconGroup.SKY, "#E1F2FA", R.drawable.ic_nawak_sky_07_cloudmist_e1f2fa),

        // Slate Palette (6)
        AppIconCatalogItem("slate_01_obsidian_06141b", "Obsidian", AppIconGroup.SLATE, "#06141B", R.drawable.ic_nawak_slate_01_obsidian_06141b),
        AppIconCatalogItem("slate_02_midnightsteel_11212d", "Midnight Steel", AppIconGroup.SLATE, "#11212D", R.drawable.ic_nawak_slate_02_midnightsteel_11212d),
        AppIconCatalogItem("slate_03_ironblue_253745", "Iron Blue", AppIconGroup.SLATE, "#253745", R.drawable.ic_nawak_slate_03_ironblue_253745),
        AppIconCatalogItem("slate_04_stormgrey_4a5c6a", "Storm Grey", AppIconGroup.SLATE, "#4A5C6A", R.drawable.ic_nawak_slate_04_stormgrey_4a5c6a),
        AppIconCatalogItem("slate_05_silvermist_9ba8ab", "Silver Mist", AppIconGroup.SLATE, "#9BA8AB", R.drawable.ic_nawak_slate_05_silvermist_9ba8ab),
        AppIconCatalogItem("slate_06_platinum_ccd0cf", "Platinum", AppIconGroup.SLATE, "#CCD0CF", R.drawable.ic_nawak_slate_06_platinum_ccd0cf),

        // Twilight Palette (6)
        AppIconCatalogItem("twilight_01_indigonight_0e1b48", "Indigo Night", AppIconGroup.TWILIGHT, "#0E1B48", R.drawable.ic_nawak_twilight_01_indigonight_0e1b48),
        AppIconCatalogItem("twilight_02_orchidmauve_c18db4", "Orchid Mauve", AppIconGroup.TWILIGHT, "#C18DB4", R.drawable.ic_nawak_twilight_02_orchidmauve_c18db4),
        AppIconCatalogItem("twilight_03_blushlilac_e2cad8", "Blush Lilac", AppIconGroup.TWILIGHT, "#E2CAD8", R.drawable.ic_nawak_twilight_03_blushlilac_e2cad8),
        AppIconCatalogItem("twilight_04_periwinkle_87a7d0", "Periwinkle", AppIconGroup.TWILIGHT, "#87A7D0", R.drawable.ic_nawak_twilight_04_periwinkle_87a7d0),
        AppIconCatalogItem("twilight_05_dusknavy_27425d", "Dusk Navy", AppIconGroup.TWILIGHT, "#27425D", R.drawable.ic_nawak_twilight_05_dusknavy_27425d),
        AppIconCatalogItem("twilight_06_deepharbor_0e1f2f", "Deep Harbor", AppIconGroup.TWILIGHT, "#0E1F2F", R.drawable.ic_nawak_twilight_06_deepharbor_0e1f2f),

        // Elan & Unique Collection (9)
        AppIconCatalogItem("elan_01_oxblood_531b24", "Oxblood", AppIconGroup.ELAN, "#531B24", R.drawable.ic_nawak_elan_01_oxblood_531b24),
        AppIconCatalogItem("elan_02_crimsonwine_6a2931", "Crimson Wine", AppIconGroup.ELAN, "#6A2931", R.drawable.ic_nawak_elan_02_crimsonwine_6a2931),
        AppIconCatalogItem("elan_03_warmtaupe_c6b7a2", "Warm Taupe", AppIconGroup.ELAN, "#C6B7A2", R.drawable.ic_nawak_elan_03_warmtaupe_c6b7a2),
        AppIconCatalogItem("elan_04_sandstone_e7d8c3", "Sandstone", AppIconGroup.ELAN, "#E7D8C3", R.drawable.ic_nawak_elan_04_sandstone_e7d8c3),
        AppIconCatalogItem("elan_05_ivorysilk_f3ece2", "Ivory Silk", AppIconGroup.ELAN, "#F3ECE2", R.drawable.ic_nawak_elan_05_ivorysilk_f3ece2),
        AppIconCatalogItem("unique_01_faefruit_d97352", "Fae Fruit", AppIconGroup.ELAN, "#D97352", R.drawable.ic_nawak_unique_01_faefruit_d97352),
        AppIconCatalogItem("unique_02_opal_6850ad", "Opal", AppIconGroup.ELAN, "#6850AD", R.drawable.ic_nawak_unique_02_opal_6850ad),
        AppIconCatalogItem("unique_03_bloodbargain_6b0733", "Blood Bargain", AppIconGroup.ELAN, "#6B0733", R.drawable.ic_nawak_unique_03_bloodbargain_6b0733),
        AppIconCatalogItem("unique_04_thorncrown_2d1036", "Thorn Crown", AppIconGroup.ELAN, "#2D1036", R.drawable.ic_nawak_unique_04_thorncrown_2d1036)
    )

    private val legacyMap = mapOf(
        "Default Master" to "00_default_master_icon",
        "default" to "00_default_master_icon",
        "Sky Horizon" to "grad_01_sky_horizon",
        "Slate Chrome" to "grad_02_slate_chrome",
        "Twilight Glow" to "grad_03_twilight_iridescent",
        "iridescent" to "grad_03_twilight_iridescent",
        "Elan Velvet" to "grad_04_elan_velvet_gold",
        "Fae Opal" to "grad_05_unique_fae_opal",
        "diamond" to "grad_05_unique_fae_opal",
        "balloon" to "slate_06_platinum_ccd0cf",
        "gradient" to "grad_01_sky_horizon",
        "levitate" to "unique_02_opal_6850ad",
        "candy" to "unique_01_faefruit_d97352",
        "holographic" to "twilight_03_blushlilac_e2cad8",
        "wavy" to "sky_06_iceblue_98d5ee",
        "cloud" to "sky_07_cloudmist_e1f2fa",
        "zen" to "elan_04_sandstone_e7d8c3",
        "lux" to "slate_01_obsidian_06141b",
        "light" to "elan_05_ivorysilk_f3ece2",
        "dark" to "sky_01_abyss_04202e"
    )

    fun resolve(idOrLegacy: String?): AppIconCatalogItem {
        val mapped = legacyMap[idOrLegacy ?: ""] ?: idOrLegacy
        return all.firstOrNull { it.id == mapped }
            ?: all.firstOrNull { it.name.equals(mapped, ignoreCase = true) }
            ?: all.first()
    }
}
