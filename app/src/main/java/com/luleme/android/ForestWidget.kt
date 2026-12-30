package com.luleme.android

import android.appwidget.*
import android.content.*
import android.widget.RemoteViews
import com.luleme.android.logic.ReminderScheduler
import kotlinx.coroutines.*
import java.time.LocalDate

class ForestWidget : AppWidgetProvider() {
    override fun onUpdate(context:Context,manager:AppWidgetManager,ids:IntArray) {
        val pending=goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try { refresh(context) } finally { pending.finish() }
        }
    }
    companion object {
        fun refresh(context:Context) {
            val manager=AppWidgetManager.getInstance(context)
            val ids=manager.getAppWidgetIds(ComponentName(context,ForestWidget::class.java))
            if(ids.isEmpty()) return
            val prefs=context.getSharedPreferences("appearance",0)
            val content=when(prefs.getString("widget","")) {
                "速记" -> "＋   一键记录"
                "计时" -> runCatching { runBlocking { Vault.last(context) }?.let { "已过 "+(System.currentTimeMillis()-it)/3600000+" 小时" } }.getOrNull()
                "月历" -> prefs.getString("heat","")
                "森林" -> if(java.time.LocalTime.now().hour in 6..18) "☀   🌲  🌲  🦌  🌲" else "☽   🌲  🦌  🌲  ✧"
                else -> "🦌   "+LocalDate.now().let { "${it.monthValue} 月 ${it.dayOfMonth} 日" }
            }
            val views=RemoteViews(context.packageName,R.layout.widget)
            views.setTextViewText(R.id.caption,content ?: "🌿")
            val intent = if(prefs.getString("widget","")=="速记")
                android.app.PendingIntent.getActivity(context,77,Intent(context,QuickEntry::class.java),
                    android.app.PendingIntent.FLAG_IMMUTABLE or android.app.PendingIntent.FLAG_UPDATE_CURRENT)
                else ReminderScheduler.activityPendingIntent(context)
            views.setOnClickPendingIntent(R.id.caption,intent)
            manager.updateAppWidget(ids,views)
        }
    }
}
