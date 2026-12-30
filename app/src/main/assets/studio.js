let artMode = 0,
  artPrivate = true,
  egg = 0,
  incoming = [],
  draftFile = '',
  currentArt
function reports() {
  const y = year(now)
  sheet(
    fun('私人报告', '年度犯罪档案'),
    line('report(yearStart(' + y + '),today)', y + ' · 鹿过的时光', '年度报告　/　翻阅 11 个章节') +
      line('report(shift(today,-wd(today)),today)', '本周简报') +
      line('report(first(today),today)', '本月报告') +
      line('report(...period())', '当前统计区间') +
      line('dates(2)', '自选时间') +
      line('report(R.length?mid(key(R[0].timestamp)):today,today)', '全部时光') +
      [...new Set(R.map((r) => year(r.timestamp)))]
        .reverse()
        .filter((t) => t !== y)
        .map((t) => line('report(yearStart(' + t + '),yearStart(' + (t + 1) + ')-day)', t + ' 年回顾'))
        .join('') +
      '<h3>数据画廊</h3><div class="chips">' +
      ['星空', '森林', '色谱', '热力图'].map((v, i) => btn('art(' + i + ')', v)).join('') +
      '</div>',
  )
}
function report(a, b) {
  if (!P.seen) {
    P.seen = true
    save()
  }
  storyRange = [a, b]
  slide = 0
  go(4)
}
function turn(n) {
  slide = Math.max(0, slide + n)
  if (slide > 10) go(2)
  else render()
}
function highlights(list) {
  const stamp = (t) => key(t) + ' ' + hm(t) + ':' + pad(date(t).getSeconds())
  if (!list.length)
    return [
      ['最早时刻', '暂无记录'],
      ['最晚时刻', '暂无记录'],
      ['单日最多', '暂无记录'],
      ['最短间隔', '至少需要两条记录'],
    ]
  let t = list.map((r) => r.timestamp).sort((a, b) => a - b)
  const clock = (x) => date(x).getHours() * 3600 + date(x).getMinutes() * 60 + date(x).getSeconds()
  let first = t[0],
    last = first,
    gap = Infinity,
    j = 0
  t.forEach((v, i) => {
    if (clock(v) < clock(first)) first = v
    if (clock(v) > clock(last)) last = v
    if (i && v - t[i - 1] < gap) {
      gap = v - t[i - 1]
      j = i
    }
  })
  const sorted = [...totals(list)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  let [d, n] = sorted[0],
    ties = sorted.filter((v) => v[1] === n).length
  let sec = Math.floor(gap / 1000)
  return [
    ['最早时刻', stamp(first)],
    ['最晚时刻', stamp(last)],
    ['单日最多', d + ' · ' + n + ' 次' + (ties > 1 ? '（共 ' + ties + ' 天并列）' : '')],
    [
      j
        ? '最短间隔 · ' +
          (sec < 60
            ? sec + ' 秒'
            : Math.floor(sec / 3600) + ' 时 ' + (Math.floor(sec / 60) % 60) + ' 分 ' + (sec % 60) + ' 秒')
        : '最短间隔',
      j ? stamp(t[j - 1]) + '<br>至 ' + stamp(t[j]) : '至少需要两条记录',
    ],
  ]
}
function highlightView(list) {
  return (
    '<div class="moments">' +
    highlights(list)
      .map(([name, v]) => '<section><small>' + name + '</small><b>' + v + '</b></section>')
      .join('') +
    '</div>'
  )
}
function summary(a, b) {
  let list = count(a, b),
    n = list.length,
    first = list[0]?.timestamp,
    [hour, hits] = group(list, (r) => date(r.timestamp).getHours())[0] || [],
    [w] = group(list, (r) => wd(r.timestamp))[0] || [],
    [monthName] = group(list, (r) => key(r.timestamp).slice(0, 7))[0] || [],
    [mood] = group(list, (r) => moods[r.mood])[0] || [],
    g = gaps(list),
    longest = g.length ? Math.max(...g) : 0,
    i = g.indexOf(longest)
  let weekend = list.filter((r) => wd(r.timestamp) > 4).length,
    persona =
      n < 5
        ? '林间初遇'
        : weekend / n > 0.6
          ? '周末限定'
          : hour < 5
            ? '夜行旅人'
            : hour >= 22
              ? '午夜诗人'
              : hits / n > 0.35
                ? '生物钟大师'
                : avg(g) > 7
                  ? '佛系隐士'
                  : '随性旅人'
  return {
    list,
    n,
    persona,
    hour,
    w,
    g,
    pages: [
      ['序章', '鹿过的时光', year(a) === year(b) ? year(a) + ' 年的林间日记' : '一段只属于你的日记'],
      [
        '相遇',
        n ? md(first) : '留白',
        n ? '这段时光的第一条记录，写在 ' + year(first) + ' 年。' : '这段时间还没有留下记录。',
      ],
      ['足迹', n + ' 次', '散落在 ' + totals(list).size + ' 个日子里。'],
      [
        '昼夜',
        n ? pad(hour) + ':00' : '静夜',
        n ? '最常记录的一个小时，有 ' + hits + ' 条足迹。' : '等待第一颗星星亮起。',
      ],
      ['一周', n ? '星期' + week[w] : '七天', n ? '这是你记录最多的星期。' : '没有足够的数据。'],
      ['四季', monthName || '四季', n ? '这是记录最密集的月份。' : '四季依次经过。'],
      [
        '间隔',
        g.length ? +longest.toFixed(1) + ' 天' : '空白',
        g.length
          ? md(list[i].timestamp) + ' 到 ' + md(list[i + 1].timestamp) + '，最长的一段间隔。'
          : '两条记录之间，才有间隔。',
      ],
      ['心情', mood || '未填写', mood ? '这是记录后最常选择的心情。' : '你可以在记一笔时选填心情。'],
      ['林间称号', persona, n >= 5 ? '从记录分布得到的趣味称号。' : '再多一些足迹，就能看到时间偏好。'],
      ['时间印记', '四个瞬间', '按本地钟表时间统计，跨日间隔按实际时长计算。'],
      ['尾声', '时光留影', '愿下一程，你更了解自己。'],
    ],
  }
}
function storySketch(data) {
  if (slide === 9) return highlightView(data.list)
  if ([0, 1, 8, 10].includes(slide)) return ''
  const a = data.list
  const series =
    slide === 3
      ? Array.from({ length: 24 }, (_, h) => a.filter((r) => date(r.timestamp).getHours() === h).length)
      : slide === 4
        ? [...week].map((_, i) => a.filter((r) => wd(r.timestamp) === i).length)
        : slide === 5
          ? Array.from({ length: 12 }, (_, i) => a.filter((r) => month(r.timestamp) === i).length)
          : slide === 6
            ? data.g.slice(-18)
            : slide === 7
              ? moods.map((_, i) => a.filter((r) => r.mood === i).length)
              : Array.from(
                  { length: 18 },
                  (_, i) =>
                    a.filter(
                      (r) =>
                        Math.floor(
                          ((r.timestamp - storyRange[0]) / (shift(storyRange[1], 1) - storyRange[0])) * 18,
                        ) === i,
                    ).length,
                )
  let max = Math.max(1, ...series),
    w = 300 / series.length
  return (
    '<svg viewBox="0 0 320 165" style="width:100%;margin:10px 0">' +
    series
      .map((v, i) => {
        let h = 4 + (112 * v) / max,
          x = 10 + (i + 0.5) * w
        return (
          '<rect x="' +
          (x - w * 0.29) +
          '" y="' +
          (135 - h) +
          '" rx="4" width="' +
          w * 0.58 +
          '" height="' +
          h +
          '" fill="' +
          (v === max ? '#ffe2a1' : '#f8f2d594') +
          '"/><text fill="white" font-size="11" text-anchor="middle" x="' +
          x +
          '" y="154">' +
          (slide === 4
            ? week[i]
            : slide === 7
              ? moods[i]
              : slide === 5
                ? i + 1
                : slide === 3 && i % 4 === 0
                  ? i
                  : '') +
          '</text>'
        )
      })
      .join('') +
    '</svg>'
  )
}
function story() {
  let [a, b] = storyRange,
    { pages, n, g } = summary(a, b),
    [chapter, v, desc] = pages[slide]
  return `<section class="story" data-chapter="${slide}"><canvas></canvas><div class="stack"><div style="display:flex;gap:4px">${pages.map((_, i) => '<div style="flex:1;border-radius:5px;height:3px;background:' + (i <= slide ? '#f9da9d' : '#ffffff40') + '"></div>').join('')}</div>
 ${row('<span class="label">鹿 了 么　 /　 ' + pad(slide + 1) + '　' + chapter + '</span>', round('go(2)', 'close'))}</div>
 <div class="stack"><div class="label">${key(a)}　—　${key(b)}</div><h1>${v}</h1><p>${desc}</p>
 ${
   slide === 10
     ? trio([
         ['记录', n],
         ['天数', totals(count(a, b)).size],
         ['间隔 / 天', avg(g)],
       ])
     : ''
 }
 ${storySketch(summary(a, b))}${slide === 10 ? btn('art(0)', '生成纪念卡片', 'primary') : ''}</div>
 <div>${row(btn('turn(-1)', slide ? icon('prev') : '', ''), '<span>' + (slide === 10 ? '完成回顾' : '向上滑动 · 下一章') + '</span>' + round('turn(1)', slide === 10 ? 'close' : 'next'))}</div></section>`
}
function scatter(c, w, h, n, seed) {
  let rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < n; i++) {
    let x = rand() * w,
      y = rand() * h,
      r = rand() * w * 0.003 + 0.5
    c.fillStyle = i % 6 ? '#fffce4aa' : '#ffd082'
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
    if (i % 9 === 0) {
      c.fillRect(x - r * 3, y - 0.5, r * 6, 1)
      c.fillRect(x - 0.5, y - r * 3, 1, r * 6)
    }
  }
}
function stars() {
  let el = $('canvas')
  el.width = 800
  el.height = 1600
  scatter(el.getContext('2d'), 800, 1350, 120, slide + 1)
}
function art(i) {
  artMode = i
  let [a, b] =
    page === 4
      ? storyRange
      : page === 1
        ? [yearStart(year(sel)), Math.min(today, yearStart(year(sel) + 1) - day)]
        : period()
  let { n, persona, list } = summary(a, b)
  sheet(
    '纪念卡片',
    '<canvas id="poster" class="art" width="900" height="1200"></canvas>' +
      tabs(['星空', '森林', '色谱', '热力图'], i, 'art') +
      btn('artPrivate=!artPrivate;art(artMode)', artPrivate ? '已隐藏文字 · 显示详情' : '隐藏日期和次数') +
      '<small>图案仍反映记录分布，保存前请确认。热力图最多绘制最后 366 天。</small>' +
      btn('sendFile("forest.png","image/png",currentArt)', '保存图片', 'primary'),
  )
  let c = $('#poster').getContext('2d'),
    bg = c.createLinearGradient(0, 0, 0, 1200)
  bg.addColorStop(0, '#0c2136')
  bg.addColorStop(1, '#2f6155')
  c.fillStyle = bg
  c.fillRect(0, 0, 900, 1200)
  if (i === 0)
    scatter(
      c,
      900,
      900,
      n,
      list.reduce((s, r) => s + (r.timestamp % 99991), 23),
    )
  if (i === 1)
    for (let [d, v] of totals(list)) {
      let x = 50 + (800 * (mid(d) - a)) / Math.max(day, b - a),
        h = 100 + ((mid(d) / day) % 23) * 10 + v * 30
      c.fillStyle = 'hsl(' + (130 + month(mid(d)) * 4) + ' 42% ' + (30 + v * 7) + '%)'
      c.beginPath()
      c.moveTo(x, 850 - h)
      c.lineTo(x - 38, 850)
      c.lineTo(x + 38, 850)
      c.fill()
    }
  if (i === 2)
    list.forEach((r, j) => {
      c.fillStyle =
        'hsl(' + (month(r.timestamp) * 27 + 20) + ' 62% ' + (45 + date(r.timestamp).getHours()) + '%)'
      c.fillRect(55 + (j * 790) / n, 210, 790 / n + 1, 600)
    })
  if (i === 3) {
    let d = totals(list)
    rangeDays(Math.max(a, shift(b, -365)), Math.min(366, days(a, b))).forEach((t, j) => {
      let v = d.get(key(t))
      c.fillStyle = v ? 'hsl(150 55% ' + Math.min(90, 35 + v * 15) + '%)' : '#ffffff15'
      c.fillRect(63 + (j % 21) * 37, 135 + Math.floor(j / 21) * 37, 31, 31)
    })
  }
  c.fillStyle = '#fff8db'
  c.textAlign = 'center'
  c.font = '52px serif'
  c.fillText(artPrivate ? '林 间 拾 光' : persona, 450, 988)
  c.font = '26px sans-serif'
  c.fillText(artPrivate ? '✦' : key(a) + '  —  ' + key(b) + '    /    ' + n + ' 次', 450, 1060)
  currentArt = $('#poster').toDataURL().split(',')[1]
}
function pref(k, v) {
  if (k === 'animated' && !v) {
    P.dress = 0
    P.hat = 0
    P.simple = false
  }
  if (k === 'dress' || k === 'hat') {
    P.animated = true
    P.simple = false
  }
  P[k] = v
  save()
  render()
  if (modal.open) {
    if (['widget', 'delay'].includes(k)) privacy()
    else petRoom()
  }
}
function options(k, labels, values = labels) {
  let index = values.indexOf(P[k] ?? values[0])
  return (
    '<div class="chips">' +
    labels
      .map((x, i) =>
        btn(
          "pref('" + k + "'," + (typeof values[i] === 'string' ? "'" + values[i] + "'" : values[i]) + ')',
          x,
          'pill ' + (i === index ? 'active' : ''),
        ),
      )
      .join('') +
    '</div>'
  )
}
function previewMode() {
  if (demo) {
    location.reload()
    return
  }
  demo = true
  pendingSite = null
  P = { born: shift(today, -42), seen: true }
  R = []
  for (let i = 360; i > 2; i--) {
    let n = Math.abs(Math.sin(i * 317.72))
    if (n > 0.48) continue
    for (let j = 0; j < (n < 0.042 ? 2 : 1); j++) {
      let t = shift(today, -i) + (n < 0.25 ? 21 : i % 19) * 3600000 + ((i * 19 + j * 31) % 60) * 60000
      R.push({
        timestamp: t,
        mood: i % 5,
        before: (i + 1) % 5,
        note: '',
        tags: [tags[i % 6]],
        stress: ['低', '中', '高'][i % 3],
        sleep: String(6 + (i % 4)),
      })
    }
  }
  R.push({
    timestamp: Date.now() - ((24 + 13) * 60 + 26) * 60000,
    mood: 1,
    before: 4,
    note: '',
    tags: ['放松', '睡前'],
  })
  sort()
  go(0)
}
function mine() {
  return (
    title('我的森林', '仅保存在本机 · 离线使用', round('petRoom()', 'leaf')) +
    card(
      '<div class="stack"><h2>外观</h2>' +
        options('theme', ['森林', '樱花', '午夜', '纯黑'], ['', 'pink', 'night', 'black']) +
        options('simple', ['插画首页', '极简首页'], [false, true]) +
        options('animated', ['晨雾原画', '互动小鹿'], [false, true]) +
        options('fun', ['普通文案', '抽象文案'], [false, true]) +
        '</div>' +
        line('organize()', '首页布局', '调整顺序和显示内容') +
        line('petRoom()', '小鹿衣橱', '围巾、头饰与场景'),
    ) +
    card(
      line(
        'previewMode()',
        demo ? '退出示例，恢复本机记录' : '体验示例日记',
        '示例中的修改不会写入本机，重启后退出',
      ) +
        line('reports()', '私人报告与数据画廊') +
        line('sites()', '最近网站', '管理关联网站与一键回访') +
        line(
          'goal()',
          '个人目标',
          P.goal ? P.goal + ' 小时' : P.weekGoal ? '每周 ' + P.weekGoal + ' 次' : '未开启',
        ) +
        line('backup()', '备份与迁移', '加密文件、JSON 和 CSV') +
        line('nativeSettings()', '应用锁、截屏与定时提醒', 'PIN · 生物识别 · 隐私保护') +
        line('privacy()', '桌面和锁定设置', '应用图标、小组件、自动锁定'),
    ) +
    btn('easter()', '鹿了么　2.1.0', 'sub')
  )
}
function nativeSettings() {
  if (host) host.settings()
  else toast('此功能需要 Android 系统')
}
function privacy() {
  sheet(
    '桌面和锁定',
    '<b>退到后台后锁定</b><small>先在应用锁中设置 PIN。延迟锁定期间可直接查看。</small>' +
      options('delay', ['立即', '30 秒', '2 分钟'], [0, 30000, 120000]) +
      '<b>桌面小组件</b><small>计时、月历会在桌面显示私人信息，不受应用锁保护。</small>' +
      options('widget', ['小鹿', '森林', '计时', '月历', '速记']) +
      '<b>启动图标</b><small>名称只影响桌面入口，系统设置仍可能显示原名。</small>' +
      row(
        btn('host?host.alias(false):nativeSettings()', '鹿了么'),
        btn('host?host.alias(true):nativeSettings()', '日历笔记'),
      ),
  )
}
function petRoom() {
  let level = Math.min(3, 1 + Math.floor(days(P.born, today) / 7) + (P.seen ? 1 : 0))
  sheet(
    '小鹿衣橱',
    '<div class="hero" style="filter:hue-rotate(' +
      (P.scene === 2 ? 60 : 0) +
      'deg) sepia(' +
      (P.scene === 1 ? 0.35 : 0) +
      ')" id="closet">' +
      deer() +
      '</div><small>每使用满一周、首次查阅报告均可解锁一组新装扮。</small><b>围巾</b>' +
      options('dress', ['无', '枫红', '湖蓝', '暮紫'].slice(0, level + 1), [0, 1, 2, 3]) +
      '<b>头饰</b>' +
      options('hat', ['无', '嫩芽', '小花', '王冠'].slice(0, level + 1), [0, 1, 2, 3]) +
      '<b>场景色调</b>' +
      options('scene', ['自然', '暖阳', '薄荷'], [0, 1, 2]),
  )
}
function organize() {
  P.order ??= [0, 1, 2, 3, 4, 5]
  P.off ??= []
  sheet(
    '首页布局',
    P.order
      .map((i, j) =>
        row(
          '<label><input type="checkbox" ' +
            (P.off.includes(i) ? '' : 'checked') +
            ' onchange="hideBlock(' +
            i +
            ')"> ' +
            ['数字概览', '最近七天', '年度报告', '生活洞察', '历史上的今天', '间隔目标'][i] +
            '</label>',
          j ? btn('up(' + j + ')', '上移') : '',
        ),
      )
      .join(''),
  )
}
function up(j) {
  let a = P.order
  a.splice(j - 1, 0, a.splice(j, 1)[0])
  save()
  render()
  organize()
}
function hideBlock(i) {
  P.off = P.off.includes(i) ? P.off.filter((x) => x !== i) : P.off.concat(i)
  save()
  render()
}
function goal() {
  sheet(
    '个人目标',
    '<small>目标由你自己设定，填 0 即可关闭，不会清除历史。</small><input id="g" type="number" min="0" placeholder="间隔小时" value="' +
      (P.goal || 0) +
      '"><label>每周目标上限<input id="weekly" type="number" min="0" value="' +
      (P.weekGoal || 0) +
      '"></label>' +
      btn(
        "P.weekGoal=Math.max(0,Math.floor(+$('#weekly').value));pref('goal',Math.max(0,+$('#g').value));modal.close()",
        '保存',
        'primary',
      ),
  )
}
function easter() {
  if (++egg === 7) {
    egg = 0
    sheet('林间秘密', '<div class="hero">发现一只摸鱼的小鹿。' + deer(true) + '</div>')
  }
}
function sendFile(name, mime, data) {
  if (host) host.send(name, mime, data)
  else {
    let link = document.createElement('a')
    link.download = name
    link.href = 'data:' + mime + ';base64,' + data
    link.click()
  }
  modal.close()
}
function b64(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 16384) s += String.fromCharCode(...bytes.subarray(i, i + 16384))
  return btoa(s)
}
const enc = (s) => new TextEncoder().encode(s),
  un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function backupKey(pass, salt) {
  let raw = await crypto.subtle.importKey('raw', enc(pass), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
function backup() {
  sheet(
    '数据管理',
    line('password(false)', '导出加密备份', '使用独立密码保护记录') +
      line('openImport()', '导入并合并', '加密文件或旧版 JSON · 预览后去重') +
      '<small>以下明文文件含敏感信息，保存时请留意位置。</small>' +
      row(btn('output(false)', '导出 JSON'), btn('output(true)', '导出 CSV')) +
      line('clearPrompt()', '清空记录'),
  )
}
function clearPrompt() {
  sheet(
    '删除全部 ' + R.length + ' 条记录？',
    '<small>无法撤销。请输入「清空」确认。</small><input id="clear">' +
      btn(
        "if($('#clear').value==='清空'){R=[];pendingSite=null;undo=null;save();modal.close();render();toast('已清空')}",
        '永久删除',
        'primary',
      ),
  )
}
function password(input) {
  sheet(
    input ? '解锁备份' : '设置备份密码',
    '<small>至少 8 个字符。请妥善保管，密码无法找回。</small><input type="password" autocomplete="off" id="pass">' +
      (input ? '' : '<input type="password" id="again" placeholder="确认密码">') +
      btn('cryptFile(' + input + ',this)', '继续', 'primary'),
  )
}
function payload() {
  return JSON.stringify({ app: '鹿了么', version: 2, exportedAt: Date.now(), records: R })
}
async function cryptFile(input, button) {
  let p = $('#pass').value
  if (p.length < 8 || (!input && p !== $('#again').value)) return alert('请检查密码和长度')
  button.disabled = true
  try {
    let salt = input ? un64(draftFile.salt) : crypto.getRandomValues(new Uint8Array(16)),
      iv = input ? un64(draftFile.iv) : crypto.getRandomValues(new Uint8Array(12)),
      k = await backupKey(p, salt)
    if (input)
      preview(
        JSON.parse(
          new TextDecoder().decode(
            await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, un64(draftFile.data)),
          ),
        ),
      )
    else
      sendFile(
        'diary-' + key(now) + '.forest',
        'application/octet-stream',
        b64(
          enc(
            JSON.stringify({
              forest: 1,
              salt: b64(salt),
              iv: b64(iv),
              data: b64(
                new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc(payload()))),
              ),
            }),
          ),
        ),
      )
  } catch {
    alert('无法处理，请检查密码、文件或系统 WebView 版本。')
  } finally {
    button.disabled = false
  }
}
function output(csv) {
  let data = payload()
  if (csv)
    data =
      '\ufeff日期,时间,记录前,记录后,标签,压力,睡眠,备注\r\n' +
      R.map((r) =>
        [
          key(r.timestamp),
          hm(r.timestamp),
          moods[r.before],
          moods[r.mood],
          (r.tags || []).join(' '),
          r.stress,
          r.sleep,
          r.note,
        ]
          .map(
            (v) =>
              '"' +
              String(v ?? '')
                .replace(/^(?=\s*[=+@-])/, "'")
                .replaceAll('"', '""') +
              '"',
          )
          .join(','),
      ).join('\r\n')
  sendFile('diary.' + (csv ? 'csv' : 'json'), csv ? 'text/csv' : 'application/json', b64(enc(data)))
}
function openImport() {
  if (host) return host.pickFile()
  let f = document.createElement('input')
  f.type = 'file'
  f.onchange = async () => receiveFile(await f.files[0].text())
  f.click()
}
function receiveFile(s) {
  try {
    draftFile = JSON.parse(s)
    if (draftFile.forest === 1) password(true)
    else preview(draftFile)
  } catch {
    alert('无法识别的备份')
  }
}
function preview(o) {
  if (!Array.isArray(o.records)) throw Error()
  let seen = new Set(R.map((r) => JSON.stringify([r.timestamp, r.mood, r.note]))),
    bad = 0,
    dupes = 0
  incoming = []
  for (let r of o.records) {
    if (
      !r ||
      !Number.isSafeInteger(r.timestamp) ||
      r.timestamp < 0 ||
      r.timestamp > Date.now() ||
      !Number.isInteger(r.mood) ||
      r.mood < -1 ||
      r.mood > 4 ||
      typeof r.note !== 'string' ||
      (r.tags != null && (!Array.isArray(r.tags) || r.tags.some((x) => typeof x !== 'string')))
    ) {
      bad++
      continue
    }
    let id = JSON.stringify([r.timestamp, r.mood, r.note])
    if (seen.has(id)) {
      dupes++
      continue
    }
    seen.add(id)
    incoming.push({
      timestamp: r.timestamp,
      mood: r.mood,
      note: r.note,
      site: safeSite(typeof r.site === 'string' ? r.site : ''),
      tags: r.tags || [],
      before: Number.isInteger(r.before) ? r.before : -1,
      stress: String(r.stress || ''),
      sleep: String(r.sleep || ''),
    })
  }
  sheet(
    '合并预览',
    '<p>新增 ' +
      incoming.length +
      ' 条 · 重复 ' +
      dupes +
      ' 条 · 无效 ' +
      bad +
      ' 条</p><small>时间、心情和备注相同视为重复，保留本机版本。</small>' +
      btn(
        'R=R.concat(incoming);sort();save();incoming=[];modal.close();render();toast("已合并")',
        '确认合并',
        'primary',
      ),
  )
}
if (!P.born) {
  P.born = today
  save()
}
render()
