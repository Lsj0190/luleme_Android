package com.luleme.android

import android.content.ComponentName
import android.content.pm.PackageManager
import android.os.Bundle
import android.util.Base64
import android.view.WindowManager
import android.webkit.*
import android.widget.Toast
import androidx.activity.compose.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.lifecycleScope
import com.luleme.android.data.SettingsStore
import com.luleme.android.logic.ReminderScheduler
import com.luleme.android.presentation.screens.*
import com.luleme.android.presentation.theme.LulemeTheme
import java.io.ByteArrayInputStream
import kotlinx.coroutines.*
import org.json.JSONObject

class MainActivity : FragmentActivity() {
    private val vault by lazy { Vault(applicationContext) }
    @Volatile private var snapshot: String? = null
    private var view: WebView? = null
    private var pending: ByteArray? = null
    private var imported: String? = null
    private val export = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val data = pending
        pending = null
        val uri = result.data?.data
        if(result.resultCode==RESULT_OK && uri!=null && data!=null) lifecycleScope.launch {
            runCatching { withContext(Dispatchers.IO) { checkNotNull(contentResolver.openOutputStream(uri,"wt")).use { it.write(data) } } }
                .onSuccess { message("已保存文件") }.onFailure { message("写入失败") }
        }
    }
    private val pick = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if(uri!=null) lifecycleScope.launch {
            runCatching { withContext(Dispatchers.IO) {
                checkNotNull(contentResolver.openInputStream(uri)).bufferedReader().use { reader ->
                    val chars = CharArray(8192)
                    val text = StringBuilder()
                    while(true) {
                        val n = reader.read(chars)
                        if(n<0) break
                        check(text.length+n <= 16000000)
                        text.append(chars,0,n)
                    }
                    text.toString()
                }
            } }.onSuccess { imported=it; deliver() }.onFailure { message("无法读取或文件超过 16 MB") }
        }
    }
    private fun message(s:String) = Toast.makeText(this,s,Toast.LENGTH_SHORT).show()
    private fun deliver() {
        val content = imported ?: return
        val web = view ?: return
        web.evaluateJavascript("typeof receiveFile==='function' && (receiveFile("+JSONObject.quote(content)+"),true)") {
            if(it=="true") imported=null
        }
    }
    private fun fallback() {
        lifecycleScope.launch {
            val p = SettingsStore.getInstance(applicationContext).snapshot()

            val now = java.time.LocalTime.now()
            val daily = p.reminderEnabled && p.reminderIds.isEmpty() && now >= java.time.LocalTime.of(p.reminderHour,p.reminderMinute)
            val last = if(p.geshenEnabled && p.geshenReminderId.toLong()==0L) withContext(Dispatchers.IO) { Vault.last(applicationContext) } else null
            if(daily || (last!=null && System.currentTimeMillis()-last>=28800000)) message("留一点时间给自己。")
        }
    }
    private fun dispatchQuick() {
        if(!QuickEntry.requested || settingsOpen) return
        val target=view ?: return
        if(!QuickEntry.take())return
        target.evaluateJavascript("typeof widgetSave==='function' && (widgetSave(),true)") {
            if(it!="true") QuickEntry.requested=true
        }
    }
    override fun onNewIntent(intent:android.content.Intent) {
        super.onNewIntent(intent)
        if(QuickEntry.requested) settingsOpen=false
    }
    override fun onResume() {
        super.onResume()
        lifecycleScope.launch {
            val p=SettingsStore.getInstance(applicationContext).snapshot()
            if(!p.lockEnabled || !p.hasPin || SessionLockState.isUnlocked) dispatchQuick()
        }
    }
    private var settingsOpen by mutableStateOf(false)
    private fun privacy(on:Boolean) {
        val flag = WindowManager.LayoutParams.FLAG_SECURE
        if(on) window.addFlags(flag) else window.clearFlags(flag)
    }
    override fun onStop() {
        super.onStop()
        val delayMs=getSharedPreferences("appearance",0).getLong("delay",0)
        if(delayMs==0L) SessionLockState.lock()
        else lifecycleScope.launch {
            kotlinx.coroutines.delay(delayMs)
            if(!lifecycle.currentState.isAtLeast(androidx.lifecycle.Lifecycle.State.STARTED)) SessionLockState.lock()
        }
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        privacy(true)
        setContent {
            LulemeTheme {
                val prefs by SettingsStore.getInstance(this).settingsFlow.collectAsState(initial=null)
                val unlocked by SessionLockState.unlocked.collectAsState()
                LaunchedEffect(prefs?.privacyModeEnabled){ privacy(prefs?.privacyModeEnabled ?: true) }
                Surface(Modifier.fillMaxSize()) {
                    Box(Modifier.safeDrawingPadding()) {
                        val p = prefs
                        when {
                            p==null -> Unit
                            p.lockEnabled && p.hasPin && !unlocked -> LockScreen(onUnlocked={})
                            settingsOpen -> {
                                BackHandler { settingsOpen=false }
                                Column {
                                    TextButton(onClick={settingsOpen=false}) { Text("‹ 返回日记") }
                                    SettingsScreen(onPrivacyModeChanged=::privacy)
                                }
                            }
                            else -> Diary()
                        }
                    }
                }
            }
        }
    }
    @Composable private fun Diary() {
        var ready by remember { mutableStateOf(false) }
        var failed by remember { mutableStateOf(false) }
        LaunchedEffect(Unit) {
            try {
                if(snapshot==null) snapshot=withContext(Dispatchers.IO){vault.open()}
                ready=true
                fallback()
            } catch(e:Exception){ failed=true }
        }
        if(failed) Text("本机记录无法解锁，已停止写入。请保留应用和备份。")
        if(!ready) return
        BackHandler { view?.evaluateJavascript("back()",null) }
        AndroidView(modifier=Modifier.fillMaxSize(),factory={ ctx ->
            WebView(ctx).apply {
                isSaveEnabled=false
                view=this
                settings.apply {
                    javaScriptEnabled=true
                    allowFileAccess=false
                    allowContentAccess=false
                    blockNetworkLoads=true
                    cacheMode=WebSettings.LOAD_NO_CACHE
                }
                webChromeClient=WebChromeClient()
                webViewClient=object: WebViewClient(){
                    override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest)=true
                    override fun shouldInterceptRequest(v:WebView,r:WebResourceRequest):WebResourceResponse {
                        val name=r.url.lastPathSegment ?: ""
                        val mime=mapOf("index.html" to "text/html","style.css" to "text/css","app.js" to "application/javascript","studio.js" to "application/javascript","insights.js" to "application/javascript","starlake.webp" to "image/webp","muse.webp" to "image/webp","woods.webp" to "image/webp")
                        if(r.url.toString()!="https://diary.invalid/"+name || name !in mime)
                            return WebResourceResponse("text/plain","utf-8",ByteArrayInputStream(byteArrayOf()))
                        return WebResourceResponse(mime[name],"utf-8",assets.open(name))
                    }
                    override fun onPageFinished(v:WebView,url:String){deliver();dispatchQuick()}
                }
                addJavascriptInterface(Bridge(),"Forest")
                loadUrl("https://diary.invalid/index.html")
            }
        },onRelease={ if(view===it)view=null;it.removeJavascriptInterface("Forest");it.destroy() })
    }
    private inner class Bridge {
        @JavascriptInterface fun load()=snapshot ?: error("locked")
        @JavascriptInterface fun store(s:String):Boolean = runCatching {
            val obj=JSONObject(s)
            val list=obj.getJSONArray("records")
            vault.write(s)
            snapshot=s
            val p=obj.getJSONObject("prefs")
            getSharedPreferences("appearance",0).edit().putLong("delay",p.optLong("delay",0))
                .putString("widget",p.optString("widget",""))
                .putString("heat",if(p.optString("widget")=="月历") p.optString("heat") else "").apply()
            runCatching { ForestWidget.refresh(applicationContext) }
            lifecycleScope.launch(Dispatchers.IO){
                val scheduler=ReminderScheduler.getInstance(applicationContext)
                if(list.length()==0) scheduler.cancelGeshen()
                else scheduler.syncGeshenFromLastRecord(list.getJSONObject(list.length()-1).getLong("timestamp"))
            }
            true
        }.getOrDefault(false)
        @JavascriptInterface fun visit(raw:String){
            if(!Regex("https://[a-z0-9-]+(\\.[a-z0-9-]+)+").matches(raw)) return
            runOnUiThread {
                runCatching {
                    startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW,android.net.Uri.parse(raw))
                        .addCategory(android.content.Intent.CATEGORY_BROWSABLE))
                }.onFailure { message("没有可用的浏览器") }
            }
        }
        @JavascriptInterface fun settings(){runOnUiThread{settingsOpen=true}}
        @JavascriptInterface fun pulse(){runOnUiThread{view?.performHapticFeedback(0)}}
        @JavascriptInterface fun exit(){runOnUiThread{moveTaskToBack(true)}}
        @JavascriptInterface fun pickFile(){runOnUiThread{pick.launch(arrayOf("*/*"))}}
        @JavascriptInterface fun send(name:String,mime:String,data:String){
            val bytes=Base64.decode(data,Base64.DEFAULT)
            runOnUiThread {
                pending=bytes
                export.launch(ActivityResultContracts.CreateDocument(mime).createIntent(this@MainActivity,name))
            }
        }
        @JavascriptInterface fun alias(plain:Boolean) {
            runOnUiThread {
                listOf(plain,!plain).forEach { b ->
                    packageManager.setComponentEnabledSetting(ComponentName(packageName,"com.luleme.android"+if(b)".Plain" else ".Original"),
                        if(b==plain) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                        PackageManager.DONT_KILL_APP)
                }
            }
        }
    }
}
