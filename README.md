<p align="center">
  <a href="https://github.com/Lsj0190/luleme_Android/releases/download/v2.1.0/luleme-Android-2.1.0-debug.apk"><strong>⬇ 下载 Android 2.1.0 · APK</strong></a>
  &nbsp; · &nbsp; <a href="https://github.com/Lsj0190/luleme_Android/releases/tag/v2.1.0">版本说明与校验值</a>
  &nbsp; · &nbsp; <a href="https://github.com/Lsj0190/luleme">HarmonyOS 版</a>
</p>
<p align="center"><sub>Android 8.0 及以上 · 调试签名</sub></p>

<h1 align="center">鹿了么 · 林间手记</h1>
<p align="center">一款记录自慰次数与心情的本地日记。无需账号，离线可用。</p>

[![Android 2.1 首页、年度报告封面和时间印记](docs/screenshots/overview.png)](docs/screenshots/overview.png)
<p align="center"><sub>Android 15 模拟器 · 示例日记　｜　首页速记　／　年度报告　／　四个瞬间</sub></p>

## 第一次打开

想先看看年报？进入 **我的 → 体验示例日记**，再点首页的 **鹿过的时光**。示例模式与本机记录分开，退出后就能回到自己的日记。

| 想做什么 | 在哪里操作 |
| :--- | :--- |
| 记下此刻 | 点首页「一键记录」，误触可以撤销。点「详细记录」可补时间、心情和备注。 |
| 从桌面速记 | 进入「我的 → 桌面和锁定设置」，选择「速记」，再从系统桌面添加小组件。开启应用锁后先解锁。 |
| 回看某一天 | 点日历中的日期查看明细，或在统计页切换区间，对比次数、活跃天数和时段分布。 |
| 换个样子 | 在「我的」切换插画与极简首页，调整明暗外观，给小鹿换装。 |
| 再次打开网站 | 详细记录里可选填 HTTPS 网址。点首页「打开上次网站」后，30 分钟内的下一次速记可关联该站点，也可提前取消。 |

## 界面一览

<p align="center">
  <a href="docs/screenshots/calendar.png"><img src="docs/screenshots/calendar.png" width="31%" alt="月历"></a>
  <a href="docs/screenshots/record.png"><img src="docs/screenshots/record.png" width="31%" alt="详细记录"></a>
  <a href="docs/screenshots/insights.png"><img src="docs/screenshots/insights.png" width="31%" alt="统计趋势"></a>
</p>
<p align="center"><sub>月历　 · 　详细记录　 · 　统计趋势</sub></p>
<p align="center">
  <a href="docs/screenshots/night.png"><img src="docs/screenshots/night.png" width="31%" alt="夜间模式"></a>
  <a href="docs/screenshots/simple.png"><img src="docs/screenshots/simple.png" width="31%" alt="极简首页"></a>
  <a href="docs/screenshots/week.png"><img src="docs/screenshots/week.png" width="31%" alt="年报 · 一周"></a>
</p>
<p align="center"><sub>夜间模式　 · 　极简首页　 · 　年报 · 一周</sub></p>

以上为界面预览，点击图片可查看大图。

## 鹿过的时光

11 章年度报告从第一条记录开始，依次回看活跃天数、常见时段、星期、月份、间隔和心情，最后生成林间称号与纪念卡片。

**第十章「时间印记」** 把四个问题放在一起。一天中最早和最晚分别是几点？哪天次数最多？间隔最短的两条记录发生在什么时候？即使两条记录跨过午夜，也按实际经过的时间计算。

## 安装与隐私

- 下载顶部的 **APK**。这是调试签名的测试版，包名为 `com.luleme.android.review`，可以和原版并存。若提示签名冲突，请先备份数据再处理。
- 在「我的」设置 PIN、生物识别、防截屏和定时提醒。应用不读取浏览历史或 Cookie，回访由外部浏览器打开，日记只保存网站来源。
- 「备份与迁移」支持加密备份，以及明文 JSON 和 CSV 导出。分享纪念卡片前请检查预览，隐藏日期和次数后，图案仍会反映记录分布。

<details>
<summary><strong>开发与构建</strong></summary>

使用 Android Studio 打开仓库，安装 Android SDK 35。在 Windows 仓库根目录运行以下命令。

```powershell
.\gradlew.bat :app:assembleDebug :app:testDebugUnitTest
```

产物位于 `app/build/outputs/apk/debug/app-debug.apk`。界面资源见 [assets](app/src/main/assets)，原生存储、应用锁和桌面组件见 [Kotlin 源码](app/src/main/java/com/luleme/android)。

</details>

---

基于 [Lobing11/luleme_Android](https://github.com/Lobing11/luleme_Android) 维护。晨雾湖岸与星夜湖畔插画由 [Muse](https://muse.ai/) 辅助创作。代码采用 [MIT 许可](LICENSE)。
