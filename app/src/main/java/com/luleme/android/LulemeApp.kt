package com.luleme.android

import android.app.Application
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.ProcessLifecycleOwner
import com.luleme.android.logic.ReminderScheduler

class LulemeApp : Application() {
    override fun onCreate() {
        super.onCreate()
        SessionLockState.lock()
        ReminderScheduler.getInstance(this).ensureChannel()
        ProcessLifecycleOwner.get().lifecycle.addObserver(object : DefaultLifecycleObserver {
            private var stopped = 0L
            override fun onStart(owner: LifecycleOwner) {
                if(stopped>0 && android.os.SystemClock.elapsedRealtime()-stopped>=getSharedPreferences("appearance",0).getLong("delay",0)) SessionLockState.lock()
            }
            override fun onStop(owner: LifecycleOwner) {
                stopped=android.os.SystemClock.elapsedRealtime()
                if(getSharedPreferences("appearance",0).getLong("delay",0)==0L) SessionLockState.lock()
            }
        })
    }
}
