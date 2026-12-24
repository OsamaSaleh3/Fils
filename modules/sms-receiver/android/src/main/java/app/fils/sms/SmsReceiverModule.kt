package app.fils.sms

import android.Manifest
import android.content.pm.PackageManager
import android.provider.Telephony
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

class SmsReceiverModule : Module() {
  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FilsSms")
    Events(EVENT)

    OnCreate { instance = WeakReference(this@SmsReceiverModule) }
    OnDestroy { instance = null }
    OnStartObserving { isListening = true }
    OnStopObserving { isListening = false }
    OnActivityEntersForeground { isForeground = true }
    OnActivityEntersBackground { isForeground = false }

    Function("hasPermission") {
      listOf(Manifest.permission.RECEIVE_SMS, Manifest.permission.READ_SMS).all {
        ContextCompat.checkSelfPermission(context, it) == PackageManager.PERMISSION_GRANTED
      }
    }

    Function("setEnabled") { enabled: Boolean ->
      SmsStore.setEnabled(context, enabled)
    }

    Function("drainPending") {
      SmsStore.drain(context).map { it.toMap() }
    }

    AsyncFunction("readInbox") { sinceMs: Double, limit: Int ->
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) {
        return@AsyncFunction emptyList<Map<String, Any>>()
      }
      val result = mutableListOf<Map<String, Any>>()
      context.contentResolver.query(
        Telephony.Sms.Inbox.CONTENT_URI,
        arrayOf(Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE),
        "${Telephony.Sms.DATE} >= ?",
        arrayOf(sinceMs.toLong().toString()),
        "${Telephony.Sms.DATE} DESC",
      )?.use { cursor ->
        while (cursor.moveToNext() && result.size < limit) {
          val body = cursor.getString(1) ?: continue
          if (!SmsStore.looksLikeBank(body)) continue
          result.add(StoredSms(cursor.getString(0) ?: "", body, cursor.getLong(2)).toMap())
        }
      }
      result
    }
  }

  companion object {
    private const val EVENT = "onSmsQueued"
    private var instance: WeakReference<SmsReceiverModule>? = null

    @Volatile
    var isListening = false

    @Volatile
    var isForeground = false

    fun notifyQueued() {
      if (isListening) instance?.get()?.sendEvent(EVENT, mapOf<String, Any?>())
    }
  }
}
