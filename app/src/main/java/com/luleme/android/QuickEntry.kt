package com.luleme.android

import android.app.Activity
import android.content.Intent
import android.os.Bundle

// Only a private, explicit widget PendingIntent may queue a write.
class QuickEntry : Activity() {
    companion object {
        var requested = false
        private var time = 0L
        fun take():Boolean {
            if(!requested)return false
            requested=false
            return android.os.SystemClock.elapsedRealtime()-time<60000
        }
    }
    override fun onCreate(state:Bundle?) {
        super.onCreate(state)
        requested=true
        time=android.os.SystemClock.elapsedRealtime()
        startActivity(Intent(this,MainActivity::class.java).apply {
            flags=Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        })
        finish()
    }
}
