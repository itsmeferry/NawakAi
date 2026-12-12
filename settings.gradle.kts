pluginManagement {
    repositories {
        google()
        // Google-hosted Maven Central mirror reduces exposure to Maven Central HTTP 429 throttling.
        maven { url = uri("https://maven-central.storage-download.googleapis.com/maven2/") }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.PREFER_SETTINGS)
    repositories {
        google()
        // Keep the mirror ahead of Maven Central as the first-choice Central source.
        maven { url = uri("https://maven-central.storage-download.googleapis.com/maven2/") }
        mavenCentral()
    }
}

rootProject.name = "NawakAi"
include(":app")

if (file("capacitor.settings.gradle").exists()) {
    apply(from = "capacitor.settings.gradle")
}
