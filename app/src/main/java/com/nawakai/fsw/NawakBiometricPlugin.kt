package com.nawakai.fsw
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
@CapacitorPlugin(name = "NawakBiometric")
class NawakBiometricPlugin : Plugin() {
  private val authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG or BiometricManager.Authenticators.BIOMETRIC_WEAK
  @PluginMethod fun isAvailable(call: PluginCall) {
    val code = BiometricManager.from(context).canAuthenticate(authenticators)
    val ret = JSObject(); ret.put("available", code == BiometricManager.BIOMETRIC_SUCCESS)
    if (code != BiometricManager.BIOMETRIC_SUCCESS) ret.put("reason", "Biometrik belum diatur / tidak tersedia di perangkat ini.")
    call.resolve(ret)
  }
  @PluginMethod fun authenticate(call: PluginCall) {
    val act = activity as? FragmentActivity ?: return call.reject("Aktivitas tidak mendukung biometrik.")
    act.runOnUiThread {
      val prompt = BiometricPrompt(act, ContextCompat.getMainExecutor(act), object : BiometricPrompt.AuthenticationCallback() {
        override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) { val r=JSObject(); r.put("success",true); call.resolve(r) }
        override fun onAuthenticationError(code: Int, msg: CharSequence) { call.reject(msg.toString()) }
      })
      prompt.authenticate(BiometricPrompt.PromptInfo.Builder().setTitle(call.getString("title") ?: "Buka NawakAi").setSubtitle(call.getString("subtitle") ?: "").setNegativeButtonText("Gunakan PIN").setAllowedAuthenticators(authenticators).build())
    }
  }
}
