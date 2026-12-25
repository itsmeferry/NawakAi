package com.nawakai.fsw

import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@CapacitorPlugin(name = "NawakGoogleAuth")
class NawakGoogleAuthPlugin : Plugin() {
    @PluginMethod
    fun signIn(call: PluginCall) {
        val activity = activity ?: run { call.reject("Activity tidak tersedia", "NO_ACTIVITY"); return }
        var serverClientId = call.getString("serverClientId")?.trim().orEmpty()
        if (serverClientId.isEmpty()) {
            val resId = activity.resources.getIdentifier("default_web_client_id", "string", activity.packageName)
            if (resId != 0) serverClientId = activity.getString(resId).trim()
        }
        if (serverClientId.isEmpty()) {
            call.reject("Web Client ID Google belum dikonfigurasi (google-services.json / VITE_FIREBASE_GOOGLE_WEB_CLIENT_ID)", "MISSING_SERVER_CLIENT_ID")
            return
        }
        val option = GetSignInWithGoogleOption.Builder(serverClientId).build()
        val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
        CoroutineScope(Dispatchers.Main).launch {
            try {
                val result = CredentialManager.create(activity).getCredential(activity, request)
                val cred = result.credential
                if (cred is CustomCredential && cred.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                    val google = GoogleIdTokenCredential.createFrom(cred.data)
                    call.resolve(JSObject().put("idToken", google.idToken).put("email", google.id))
                } else {
                    call.reject("Kredensial Google tidak dikenal", "UNKNOWN_CREDENTIAL")
                }
            } catch (e: GetCredentialCancellationException) {
                call.reject("Masuk Google dibatalkan", "USER_CANCELED")
            } catch (e: NoCredentialException) {
                call.reject("Tidak ada akun Google di perangkat ini", "NO_CREDENTIAL")
            } catch (e: GetCredentialException) {
                call.reject(e.message ?: "Login Google gagal", e.type)
            } catch (e: Exception) {
                call.reject(e.message ?: "Login Google gagal", "GOOGLE_SIGN_IN_FAILED")
            }
        }
    }
}
