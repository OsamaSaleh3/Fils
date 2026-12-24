package app.fils.sms

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class StoredSms(val sender: String, val body: String, val receivedAt: Long) {
  fun toMap(): Map<String, Any> = mapOf("sender" to sender, "body" to body, "receivedAt" to receivedAt.toDouble())
}

object SmsStore {
  private const val PREFS = "fils_sms_queue"
  private const val KEY = "pending"
  private const val KEY_ENABLED = "enabled"
  private const val MAX = 500

  private val BANK_LIKE = Regex(
    "(?i)\\bJOD\\b|\\bJD\\b|JOD\\d|\\d\\s*JOD|دينار|د\\.أ|د\\.ا|\\bUSD\\b|cliq|كليك|balance|رصيد|الرصيد"
  )

  fun looksLikeBank(body: String): Boolean = BANK_LIKE.containsMatchIn(body)

  fun isEnabled(context: Context): Boolean =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_ENABLED, false)

  fun setEnabled(context: Context, enabled: Boolean) {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY_ENABLED, enabled)
    if (!enabled) prefs.putString(KEY, "[]")
    prefs.apply()
  }

  @Synchronized
  fun add(context: Context, sms: StoredSms) {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val list = JSONArray(prefs.getString(KEY, "[]"))
    list.put(JSONObject().put("sender", sms.sender).put("body", sms.body).put("receivedAt", sms.receivedAt))
    val trimmed = JSONArray()
    val from = maxOf(0, list.length() - MAX)
    for (i in from until list.length()) trimmed.put(list.get(i))
    prefs.edit().putString(KEY, trimmed.toString()).apply()
  }

  @Synchronized
  fun drain(context: Context): List<StoredSms> {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val list = JSONArray(prefs.getString(KEY, "[]"))
    prefs.edit().putString(KEY, "[]").commit()
    return (0 until list.length()).map {
      val o = list.getJSONObject(it)
      StoredSms(o.optString("sender"), o.optString("body"), o.optLong("receivedAt"))
    }
  }
}
