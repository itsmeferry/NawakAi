# Capacitor & Plugin R8 Keep Rules
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,Exceptions

-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep class org.apache.cordova.** { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# App Classes & Native Bridge
-keep class com.nawakai.fsw.** { *; }
-keep class com.nawakai.fsw.NawakVoicePlugin { *; }
-keep class com.nawakai.fsw.NawakVoiceTileService { *; }
-keep class android.media.session.** { *; }

# AndroidX Startup, WorkManager & ProfileInstaller
-keep class * implements androidx.startup.Initializer { *; }
-keep class androidx.work.** { *; }
-keep class * extends androidx.work.ListenableWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}
-keep class * extends androidx.work.CoroutineWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}
-keep class androidx.profileinstaller.** { *; }

-dontwarn org.apache.cordova.**
-dontwarn com.getcapacitor.**
