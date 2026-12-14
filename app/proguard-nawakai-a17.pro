# NawakAi Android 17 (API 37) R8 Release Safe Rules
# Pastikan gradle.properties: android.enableR8.fullMode=false
# Pastikan build.gradle.kts: isShrinkResources = false

-keep class com.getcapacitor.** { *; }
-keep class com.nawakai.fsw.** { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod <methods>;
}

-keep class androidx.work.** { *; }
-keep class * extends androidx.work.Worker { *; }
-keep class * extends androidx.work.CoroutineWorker { *; }
-keep class androidx.startup.Initializer { *; }
-keep class * implements androidx.startup.Initializer { *; }

-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-dontwarn android.app.appfunctions.**
-dontwarn androidx.core.app.**
