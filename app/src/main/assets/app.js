'use strict'
const $ = (s) => document.querySelector(s),
  main = $('main'),
  nav = $('nav'),
  modal = $('dialog'),
  host = window.Forest
const pad = (n) => String(n).padStart(2, '0'),
  day = 86400000,
  date = (t) => new Date(t),
  key = (t) => {
    let d = date(t)
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  },
  mid = (s) => +date(s + 'T00:00'),
  shift = (t, n) => {
    let d = date(t)
    return d.setDate(d.getDate() + n)
  },
  days = (a, b) => Math.round((Date.parse(key(b)) - Date.parse(key(a))) / day) + 1
const hm = (t) => pad(date(t).getHours()) + ':' + pad(date(t).getMinutes()),
  week = '一二三四五六日',
  wd = (t) => (date(t).getDay() + 6) % 7,
  md = (t) => date(t).getMonth() + 1 + '月' + date(t).getDate() + '日',
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
const icons = {
  首页: 'M3 10L12 3L21 10V20H15V14H9V20H3Z',
  日历: 'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M9 15H10M14 15H15',
  统计: 'M4 20V11H7V20ZM11 20V4H14V20ZM18 20V8H21V20Z',
  我的: 'M12 12a4.5 4.5 0 1 0 0-9a4.5 4.5 0 1 0 0 9M4 21Q4 15 12 15Q20 15 20 21',
  plus: 'M12 4V20M4 12H20',
  next: 'M9 6L15 12L9 18',
  prev: 'M15 6L9 12L15 18',
  close: 'M6 6L18 18M6 18L18 6',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0',
  hide: 'M3 3L21 21M3 12Q5 8 7 8M10 5Q17 4 22 12L20 15M5 15Q10 22 16 18',
  leaf: 'M4 21L14 11M6 19C-1 4 15 7 20 3Q23 22 6 19Z',
  star: 'M11 3Q11 12 3 13Q11 14 11 22Q12 14 20 13Q12 12 11 3M19 2V8M16 5H22',
  book: 'M4 5Q8 3 12 6Q16 3 20 5V20Q16 18 12 21Q8 18 4 20ZM12 6V20',
  down: 'M6 9L12 15L18 9',
  lock: 'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17',
}
function icon(i, w = 21) {
  return (
    '<svg width="' +
    w +
    '" height="' +
    w +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[i] +
    '"/></svg>'
  )
}
const btn = (a, b, c = 'pill') =>
    '<button type="button" class="' + c + '" onclick="' + esc(a) + '">' + b + '</button>',
  round = (a, i, label = i) =>
    btn(a, icon(i) + '<span style="position:absolute;clip-path:inset(100%)">' + label + '</span>', 'round'),
  card = (s) => '<section class="card">' + s + '</section>',
  row = (a, b) => '<div class="row">' + a + b + '</div>',
  line = (a, b, c = '') =>
    btn(a, '<span>' + b + '<small>' + c + '</small></span>' + icon('next', 17), 'line'),
  title = (s, t, b = '') =>
    '<header><div><h1>' + s + '</h1><small>' + t + '</small></div>' + b + '</header>'
let demo = false
let state = JSON.parse(host ? host.load() : localStorage.forest || '{}'),
  R = state.records || [],
  P = state.prefs || {},
  now = Date.now(),
  today = mid(key(now)),
  sel = today,
  page = 0,
  range = P.range || 1,
  timer,
  undo,
  cover = false,
  hold = false,
  press
const moods = ['愉悦', '放松', '兴奋', '疲惫', '一般'],
  tags = ['睡前', '压力', '无聊', '放松', '熬夜', '独处'],
  count = (a, b) => R.filter((r) => r.timestamp >= a && r.timestamp < shift(b, 1)),
  rangeDays = (t, n) => Array.from({ length: n }, (_, i) => shift(t, i)),
  sort = () => R.sort((a, b) => a.timestamp - b.timestamp),
  latest = () => R.at(-1)?.timestamp,
  fun = (a, b) => (P.fun ? b : a)
sort()
function save() {
  if (demo) return
  if (!pendingSite || pendingSite.until <= Date.now() || !R.some((r) => r.site === pendingSite.site))
    pendingSite = null
  P.pendingSite = pendingSite
  if (P.widget === '月历') {
    let m = first(today),
      d = totals(R)
    P.heat = (
      '　'.repeat(wd(m)) +
      rangeDays(m, days(m, first(m, 1)) - 1)
        .map((t) => '▫▪◼◆'[Math.min(3, d.get(key(t)) || 0)])
        .join('')
    )
      .match(/.{1,7}/g)
      .join('\n')
  } else delete P.heat
  let value = JSON.stringify({ records: R, prefs: P })
  if (host) {
    if (!host.store(value)) {
      alert('无法写入本机，请检查存储空间')
      location.reload()
      throw Error('save')
    }
  } else localStorage.forest = value
}
function toast(s, f) {
  clearTimeout(timer)
  undo = f
  $('aside').innerHTML = esc(s) + (f ? btn('undo();toast("已撤销")', '撤销', '') : '')
  timer = setTimeout(() => {
    $('aside').innerHTML = ''
    undo = null
  }, 4800)
}
function sheet(t, s) {
  modal.innerHTML =
    '<div class="stack">' +
    row('<h2>' + t + '</h2>', round('modal.close()', 'close', '关闭')) +
    s +
    '</div>'
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
modal.onclick = (e) => {
  if (e.target === modal && e.clientY < modal.getBoundingClientRect().top) modal.close()
}
function deer(sleep = false) {
  return `<svg class="deer ${sleep ? 'sleep' : ''}" onclick="pet(this)" viewBox="0 0 150 145">
<ellipse cx="83" cy="134" rx="57" ry="6" fill="#193222" opacity=".2"/>
<path fill="#9d552b" d="M60 92L55 129Q56 135 62 131L76 96M101 89L111 130Q117 135 118 128L116 85"/>
<path fill="#fff8e6" d="M111 86Q137 85 135 60Q112 63 111 86"/>
<path fill="#cf7339" d="M48 60C39 76 42 100 65 108L66 131Q69 136 73 131L80 108L96 107L102 132Q107 136 110 131L108 106C133 84 112 61 90 71Q65 80 62 59Z"/>
<path fill="#ffebcb" d="M47 65Q34 102 67 109Q53 97 60 67M77 107Q87 97 99 107"/>
<g fill="#fff1ce"><circle cx="83" cy="83" r="3"/><circle cx="94" cy="79" r="3.5"/><circle cx="104" cy="85" r="3"/><circle cx="92" cy="90" r="2.5"/></g>
${P.dress ? '<path d="M44 71Q56 79 66 70L88 96" fill="none" stroke="' + ['', '#a73523', '#185385', '#7e4789'][P.dress] + '" stroke-width="9" stroke-linecap="round"/>' : ''}
<g class="head"><path d="M38 36Q25 25 32 8M30 22L18 15M57 35Q72 20 65 6M67 20L78 12" stroke="#623b27" stroke-width="5" stroke-linecap="round" fill="none"/>
<path fill="#af5826" d="M40 41Q6 48 7 21Q25 20 40 41M54 39Q70 14 92 22Q86 47 54 39"/>
<path fill="#f9bb87" d="M31 38Q16 39 12 26M65 37Q80 38 86 26"/>
<path fill="#dd8646" d="M23 42C24 21 64 18 69 41Q81 71 45 74C18 76 9 59 23 42"/>
<path fill="#ffebcf" d="M21 48Q26 59 40 47Q52 59 66 48Q76 74 42 74Q9 71 21 48"/>
<g fill="#352722"><g class="eye"><ellipse cx="29" cy="49" rx="3.4" ry="4.7"/><ellipse cx="55" cy="49" rx="3.4" ry="4.7"/></g><ellipse cx="41" cy="57" rx="4.5" ry="3"/></g>
<path d="M38 62Q41 65 44 62" stroke="#553022" fill="none"/>
<path stroke="#f4a082" stroke-width="4" stroke-linecap="round" d="M25 56h5M55 56h5"/>
${P.hat ? '<text x="28" y="32" font-size="24">' + ['', '🌱', '🌼', '👑'][P.hat] + '</text>' : ''}</g></svg>`
}
function pet(e) {
  e.classList.remove('jump')
  void e.getBoundingClientRect()
  e.classList.add('jump')
  e.classList.toggle('sleep')
  host?.pulse()
}
function go(i) {
  if (i === 1 && page !== 1) {
    sel = today
    annual = false
  }
  if (i !== page) {
    $('aside').innerHTML = ''
    undo = null
  }
  page = i
  modal.close()
  cover = false
  render()
  scrollTo(0, 0)
}
function back() {
  if (modal.open) modal.close()
  else if (page === 4) go(2)
  else if (page || cover) go(0)
  else host?.exit()
}
function render() {
  now = Date.now()
  today = mid(key(now))
  document.body.className = P.theme || ''
  nav.innerHTML =
    page === 4 || cover
      ? ''
      : ['首页', '日历', 'plus', '统计', '我的']
          .map((t, i) =>
            i === 2
              ? `<button class="add" aria-label="记一笔" oncontextmenu="return false" onpointerdown="startPress()" onpointercancel="clearTimeout(press)" onpointerleave="clearTimeout(press)" onpointerup="clearTimeout(press)" onclick="if(!hold)edit();hold=false">${icon(t, 27)}</button>`
              : btn(
                  'go(' + (i > 2 ? i - 1 : i) + ')',
                  icon(t) + t,
                  (i > 2 ? i - 1 : i) === page ? 'active' : '',
                ),
          )
          .join('')
  main.innerHTML = cover ? calendar() : [home, calendar, stats, mine, story][page]()
  tick()
  if (page === 4) stars()
  if (page === 2) document.querySelectorAll('.chart').forEach((e) => (e.scrollLeft = e.scrollWidth))
}
// Keep only the origin. Never retain paths, query tokens or credentials.
function safeSite(raw) {
  if (!raw || !/^https:\/\//i.test(raw.trim())) return ''
  try {
    let u = new URL(raw.trim())
    return u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)
      ? u.origin
      : ''
  } catch {
    return ''
  }
}
function recentSite() {
  return (
    R.slice()
      .reverse()
      .find((r) => safeSite(r.site))?.site || ''
  )
}
let pendingSite = P.pendingSite?.until > Date.now() ? P.pendingSite : null
function revisit(raw) {
  const site = safeSite(raw)
  if (!site) return
  pendingSite = { site, until: Date.now() + 1800000 }
  save()
  if (host) host.visit(site)
  else window.open(site, '_blank', 'noopener,noreferrer')
  render()
}
function quickActions() {
  const site = safeSite(recentSite())
  const armed = pendingSite && pendingSite.until > Date.now()
  return (
    '<div class="quick">' +
    btn('edit()', icon('book', 18) + '　详细记录', 'detail') +
    btn('quickSave()', icon('plus', 21) + ' 一键记录', 'fast') +
    '</div>' +
    (P.hide
      ? ''
      : site
        ? '<div class="row recent">' +
          btn('revisit(recentSite())', icon('next', 16) + ' 打开上次网站', '') +
          (armed
            ? btn('pendingSite=null;save();render()', '取消关联', '')
            : btn('sites()', '管理 · 30 分钟关联', '')) +
          '</div>'
        : '')
  )
}
function sites() {
  let sites = [...new Set(R.map((r) => safeSite(r.site)).filter(Boolean))].reverse()
  sheet(
    '最近网站',
    '<small>仅保存 HTTPS 域名。点击打开后，30 分钟内下一次快速记录会关联该网站，可在首页取消。不会读取 Cookie 或浏览记录。</small>' +
      (sites.map((v, i) => line("revisit('" + v + "');modal.close()", esc(v.slice(8)))).join('') ||
        '<p>在详细记录中粘贴网址即可。</p>') +
      (sites.length
        ? btn(
            "if(confirm('移除所有记录中的网址？')){R.forEach(r=>delete r.site);pendingSite=null;undo=null;save();modal.close();render();toast('已移除')}",
            '清除网站信息',
          )
        : ''),
  )
}
function widgetSave() {
  if (demo) {
    toast('示例模式未写入真实日记')
    return
  }
  go(0)
  quickSave()
}
function quickSave() {
  const timestamp = Date.now()
  if (latest() && timestamp - latest() < 2000) return
  const site = pendingSite?.until > timestamp ? safeSite(pendingSite.site) : ''
  pendingSite = null
  add({ timestamp, mood: -1, note: '', tags: [], site })
  $('.hero .deer')?.classList.add('jump')
  $('.hero')?.classList.add('saved')
}
function startPress() {
  clearTimeout(press)
  hold = false
  press = setTimeout(() => {
    hold = true
    quickSave()
  }, 620)
}
function tick() {
  if (!$('#clock')) return
  let d = Math.floor((Date.now() - latest()) / 60000),
    s = P.hide
      ? '•• •• ••'
      : !R.length
        ? '尚无记录'
        : (P.hours ? '' : '<b>' + pad(Math.floor(d / 1440)) + '</b> 天  ') +
          '<b>' +
          pad(Math.floor(d / 60) % (P.hours ? Infinity : 24)) +
          '</b> 时  <b>' +
          pad(d % 60) +
          '</b> 分'
  if ($('#clock').innerHTML !== s) $('#clock').innerHTML = s
}
setInterval(() => {
  if (key(Date.now()) !== key(today) && !modal.open) render()
  else tick()
}, 10000)
function trio(a) {
  return (
    '<div class="trio">' +
    a.map(([s, v]) => '<div><small>' + s + '</small><div class="num">' + v + '</div></div>').join('') +
    '</div>'
  )
}
function home() {
  let h = date(now).getHours(),
    m = date(now).getMonth(),
    night = h < 6 || h >= 19 || P.theme === 'night' || P.theme === 'black',
    weekStart = shift(today, -wd(today)),
    n = [today, weekStart, mid(key(now).slice(0, 8) + '01')].map((a) => count(a, today).length)
  let last = count(shift(today, -6), today),
    old = R.filter((r) => r.timestamp < today && key(r.timestamp).slice(5) === key(now).slice(5))
  let blocks = [
    card(trio(['今日', '本周', '本月'].map((x, i) => [x, P.hide ? '••' : n[i]]))),
    card(
      row('<h2>最近七天</h2>', btn('range=0;go(2)', last.length + ' 次 ' + icon('next', 14), '')) +
        bars(
          rangeDays(shift(today, -6), 7).map((t) => [t === today ? '今' : week[wd(t)], count(t, t).length]),
        ),
    ),
    btn(
      'reports()',
      '<div class="row"><div>' +
        icon('book') +
        '　<b>' +
        date(now).getFullYear() +
        ' · 鹿过的时光</b></div>' +
        icon('next') +
        '</div><small>翻开你的私人年度报告</small>',
      'banner',
    ),
    card(
      '<h2>' +
        icon('star') +
        ' 生活洞察</h2><p style="margin-top:9px">' +
        insight(count(shift(today, -29), today)) +
        '</p>',
    ),
    old.length
      ? card(
          '<h2>历史上的今天</h2>' +
            old.map((r) => line('edit(' + R.indexOf(r) + ')', key(r.timestamp), esc(r.note))).join(''),
        )
      : '',
    P.goal || P.weekGoal
      ? card(
          (P.goal
            ? '<h2>间隔目标 · ' +
              P.goal +
              ' 小时</h2><progress value="' +
              (now - (latest() || now)) +
              '" max="' +
              P.goal * 3600000 +
              '"></progress>'
            : '') + (P.weekGoal ? '<p>本周 ' + n[1] + ' 次 · 个人目标 ' + P.weekGoal + ' 次以内</p>' : ''),
        )
      : '',
  ]
  return (
    title(
      '鹿了么',
      md(now) + ' · 星期' + week[wd(now)] + (demo ? '　·　示例' : ''),
      '<div class="row">' +
        round('toggleHide()', P.hide ? 'hide' : 'eye', '隐藏数据') +
        round('cover=true;annual=false;sel=today;toast("");render()', 'lock', '普通日历') +
        '</div>',
    ) +
    `<section class="hero ${P.animated || P.dress || P.hat ? '' : 'painted'} ${P.simple ? 'minimal' : night ? 'moon' : h >= 16 ? 'dusk' : ['winter', 'spring', 'summer', 'autumn'][Math.floor(((m + 1) % 12) / 3)]}" style="${P.scene === 1 ? 'filter:sepia(.35)' : P.scene === 2 ? 'filter:hue-rotate(60deg)' : ''}">
 <div>距上次记录</div><button id="clock" onclick="P.hours=!P.hours;save();tick()"></button>
 <div style="font-size:12px;opacity:.8">${P.hide ? '已隐藏' : latest() ? '上次 · ' + md(latest()) + ' ' + hm(latest()) : '点「一键记录」即可保存'}</div>${deer(night)}${night ? Array.from({ length: 17 }, (_, i) => '<i style="left:' + i * 6 + '%;top:' + ((i * 37) % 91) + '%;animation-delay:-' + i + 's"></i>').join('') : ''}</section>` +
    quickActions() +
    (P.order || [0, 1, 2, 3, 4, 5])
      .map((i) => (P.off?.includes(i) || (P.hide && i !== 0) ? '' : blocks[i]))
      .join('')
  )
}
let longPress
main.addEventListener('pointerdown', (e) => {
  if (!page && !cover && e.target.closest('.card,.banner')) longPress = setTimeout(organize, 700)
})
for (const t of ['pointercancel', 'pointerup', 'pointermove'])
  main.addEventListener(t, () => clearTimeout(longPress))
function toggleHide() {
  P.hide = !P.hide
  save()
  render()
}
function add(r, i = -1) {
  if (i < 0 && latest() && Math.abs(latest() - r.timestamp) < 1500) return toast('刚刚已经保存')
  if (page === 1) sel = mid(key(r.timestamp))
  let old = R.slice()
  if (i < 0) R.push(r)
  else R[i] = r
  sort()
  save()
  modal.close()
  render()
  host?.pulse()
  toast(fun('已保存记录', '案发现场已存档'), () => {
    R = old
    save()
    render()
  })
}
function edit(i = -1, t = Date.now()) {
  clearTimeout(press)
  let r = R[i] || { timestamp: t, mood: -1, note: '' },
    all = [...new Set([...tags, ...R.flatMap((v) => v.tags || [])])]
  sheet(
    i < 0 ? '记一笔' : '编辑记录',
    `<form class="stack" onsubmit="event.preventDefault();submitEntry(this,${i})">
 <div class="row"><input required type="date" name="d" max="${key(Date.now())}" value="${key(r.timestamp)}"><input required type="time" name="h" value="${hm(r.timestamp)}"></div>
 ${['记录前', '记录后'].map((s, j) => '<div>' + s + '的心情</div><div class="chips">' + moods.map((x, k) => btn('pick(this,' + k + ')', x, 'pill ' + ((j ? r.mood : r.before) === k ? 'active' : '')).replace('<button ', '<button data-k="' + k + '" ')).join('') + '</div>').join('')}
 <div>标签</div><div class="chips" id="tags">${all.map((x) => btn("this.classList.toggle('active')", esc(x), 'pill ' + (r.tags?.includes(x) ? 'active' : ''))).join('')}</div>
 <input name="extra" placeholder="自定义标签，用空格分开" maxlength="80">
 <div class="row"><select style="min-width:116px" name="stress"><option value="">压力 · 可选</option>${['低', '中', '高'].map((v) => '<option ' + (r.stress === v ? 'selected' : '') + '>' + v + '</option>').join('')}</select><input type="number" name="sleep" min="0" max="24" step=".5" value="${esc(r.sleep)}" placeholder="睡眠小时数"></div>
 <label>关联网站 · 可选<input name="site" type="url" value="${esc(safeSite(r.site))}" placeholder="https://example.com"></label><small>只保留域名，不保存网页路径和登录信息。</small>
 <textarea name="note"  maxlength="4000" placeholder="留一句话给自己…">${esc(r.note)}</textarea>
 <button class="primary">保存记录</button>${i < 0 ? '' : btn('removeEntry(' + i + ')', '删除记录', '')}</form>`,
  )
}
function pick(b) {
  let on = b.classList.contains('active')
  b.parentNode.querySelectorAll('button').forEach((e) => e.classList.remove('active'))
  if (!on) b.classList.add('active')
}
function submitEntry(f, i) {
  if (f.site.value.trim() && !safeSite(f.site.value))
    return alert('请填写 HTTPS 网址，不含用户名、密码或端口')
  let timestamp = +date(f.d.value + 'T' + f.h.value)
  if (timestamp > Date.now() || !Number.isFinite(timestamp)) return alert('请选择已经过去的时间')
  let [before, mood] = [...f.querySelectorAll('.chips')].map((e) =>
    Number(e.querySelector('.active')?.dataset.k ?? -1),
  )
  add(
    {
      timestamp,
      mood,
      before,
      note: f.note.value,
      site: safeSite(f.site.value),
      tags: [
        ...new Set(
          [...f.querySelectorAll('#tags .active')]
            .map((e) => e.textContent)
            .concat(f.extra.value.split(/\s+/).filter(Boolean)),
        ),
      ],
      stress: f.stress.value,
      sleep: f.sleep.value,
    },
    i,
  )
}
function removeEntry(i) {
  let old = R.slice()
  R.splice(i, 1)
  save()
  modal.close()
  render()
  toast(fun('已删除', '已销毁相关证据'), () => {
    R = old
    save()
    render()
  })
}
