package app.fils.sms

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Telephony
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

class SmsBroadcastReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
    if (!SmsStore.isEnabled(context)) return
    val parts = Telephony.Sms.Intents.getMessagesFromIntent(intent) ?: return
    val bySender = linkedMapOf<String, Pair<StringBuilder, Long>>()
    for (part in parts) {
      val sender = part.originatingAddress ?: ""
      val entry = bySender.getOrPut(sender) { StringBuilder() to part.timestampMillis }
      entry.first.append(part.messageBody ?: "")
    }

    var kept = 0
    for ((sender, entry) in bySender) {
      val body = entry.first.toString()
      if (!SmsStore.looksLikeBank(body)) continue
      SmsStore.add(context, StoredSms(sender, body, entry.second))
      kept++
    }
    if (kept == 0) return

    SmsReceiverModule.notifyQueued()
    if (!SmsReceiverModule.isForeground) notifyUser(context)
  }

  private fun notifyUser(context: Context) {
    if (Build.VERSION.SDK_INT >= 33 &&
      ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
    ) return

    val manager = context.getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= 26 && manager.getNotificationChannel(CHANNEL) == null) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL, "رسائل البنك", NotificationManager.IMPORTANCE_DEFAULT)
      )
    }
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    val tap = launch?.let {
      PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val notification = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(context.applicationInfo.icon)
      .setContentTitle("رسالة بنك جديدة")
      .setContentText("افتح Fils لتراجعها وتسجّلها")
      .setAutoCancel(true)
      .setContentIntent(tap)
      .build()
    NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, notification)
  }

  companion object {
    private const val CHANNEL = "bank-sms"
    private const val NOTIFICATION_ID = 4101
  }
}
