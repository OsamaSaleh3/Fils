package app.fils.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.text.SpannableString
import android.text.Spanned
import android.text.style.RelativeSizeSpan
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar

class FilsWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    render(context, manager, ids)
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    render(context, manager, intArrayOf(id))
  }

  companion object {
    private const val PREFS = "fils_widget"
    private const val DAY_MS = 24L * 60 * 60 * 1000

    fun save(context: Context, spent: Long, budget: Long, cycleEnd: Long) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        .putLong("spent", spent)
        .putLong("budget", budget)
        .putLong("end", cycleEnd)
        .putBoolean("ready", true)
        .apply()
      refresh(context)
    }

    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, FilsWidgetProvider::class.java))
      if (ids.isNotEmpty()) render(context, manager, ids)
    }

    private fun render(context: Context, manager: AppWidgetManager, ids: IntArray) {
      for (id in ids) {
        val views = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          RemoteViews(
            mapOf(
              SizeF(110f, 40f) to buildViews(context, R.layout.fils_widget_small),
              SizeF(160f, 90f) to buildViews(context, R.layout.fils_widget_medium),
              SizeF(160f, 140f) to buildViews(context, R.layout.fils_widget),
            ),
          )
        } else {
          val options = manager.getAppWidgetOptions(id)
          val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110)
          val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 180)
          val layout = when {
            width < 160 || height < 90 -> R.layout.fils_widget_small
            height < 140 -> R.layout.fils_widget_medium
            else -> R.layout.fils_widget
          }
          buildViews(context, layout)
        }
        manager.updateAppWidget(id, views)
      }
    }

    private fun startOfDay(ms: Long): Long {
      val c = Calendar.getInstance().apply {
        timeInMillis = ms
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
      return c.timeInMillis
    }

    private fun formatFils(amount: Long): String {
      val abs = Math.abs(amount)
      val dinars = String.format(java.util.Locale.US, "%,d", abs / 1000)
      val fils = String.format(java.util.Locale.US, "%03d", abs % 1000)
      return "\u2066$dinars.$fils\u2069"
    }

    private fun amountText(fils: Long): CharSequence {
      val number = formatFils(fils)
      val text = SpannableString("$number د.أ")
      text.setSpan(RelativeSizeSpan(0.5f), number.length, text.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      return text
    }

    private fun daysText(n: Long): String = when {
      n == 1L -> "يوم واحد"
      n == 2L -> "يومين"
      n in 3..10 -> "$n أيام"
      else -> "$n يوم"
    }

    private fun buildViews(context: Context, layout: Int): RemoteViews {
      val views = RemoteViews(context.packageName, layout)
      val full = layout != R.layout.fils_widget_small
      val daily = layout == R.layout.fils_widget
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { intent ->
        val pending = PendingIntent.getActivity(
          context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        views.setOnClickPendingIntent(android.R.id.background, pending)
      }

      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      if (!prefs.getBoolean("ready", false)) return views

      val spent = prefs.getLong("spent", 0)
      val budget = prefs.getLong("budget", 0)
      val end = prefs.getLong("end", 0)
      val today = startOfDay(System.currentTimeMillis())
      val daysLeft = maxOf(1L, Math.round((startOfDay(end) - today).toDouble() / DAY_MS))
      if (full) {
        views.setTextViewText(R.id.fils_widget_days, "${daysText(daysLeft)} للشهر")
        views.setViewVisibility(R.id.fils_widget_days, View.VISIBLE)
      }

      if (budget > 0) {
        val remaining = budget - spent
        if (remaining >= 0) {
          views.setTextViewText(R.id.fils_widget_label, "باقي من الميزانية")
          views.setTextViewText(R.id.fils_widget_amount, amountText(remaining))
          if (full) {
            if (daily) views.setTextViewText(R.id.fils_widget_daily, "بتقدر تصرف ${formatFils(remaining / daysLeft)} باليوم")
            showProgress(views, over = false, used = spent * 1000 / budget)
          }
        } else {
          views.setTextViewText(R.id.fils_widget_label, "تجاوزت الميزانية بـ")
          views.setTextViewText(R.id.fils_widget_amount, amountText(-remaining))
          if (full) {
            if (daily) views.setTextViewText(R.id.fils_widget_daily, "صرفت ${formatFils(spent)} من ${formatFils(budget)}")
            showProgress(views, over = true, used = 1000)
          }
        }
      } else {
        views.setTextViewText(R.id.fils_widget_label, "صرفت هذا الشهر")
        views.setTextViewText(R.id.fils_widget_amount, amountText(spent))
        if (full) {
          if (daily) views.setTextViewText(R.id.fils_widget_daily, "حدّد ميزانية بالتطبيق ليبين المسموح باليوم")
          views.setViewVisibility(R.id.fils_widget_progress, View.GONE)
          views.setViewVisibility(R.id.fils_widget_progress_over, View.GONE)
        }
      }
      return views
    }

    private fun showProgress(views: RemoteViews, over: Boolean, used: Long) {
      views.setViewVisibility(R.id.fils_widget_progress, if (over) View.GONE else View.VISIBLE)
      views.setViewVisibility(R.id.fils_widget_progress_over, if (over) View.VISIBLE else View.GONE)
      if (!over) views.setProgressBar(R.id.fils_widget_progress, 1000, used.coerceIn(0L, 1000L).toInt(), false)
    }
  }
}
