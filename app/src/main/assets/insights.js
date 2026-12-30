let annual = false,
  zoom = 12,
  custom = [],
  compare = [],
  bucket = 0,
  storyRange,
  slide = 0
const year = (t) => date(t).getFullYear(),
  month = (t) => date(t).getMonth(),
  first = (t, n = 0) => +new Date(year(t), month(t) + n, 1),
  yearStart = (y) => +new Date(y, 0, 1),
  sum = (a) => a.reduce((s, v) => s + v, 0),
  avg = (a) => (a.length ? +(sum(a) / a.length).toFixed(1) : '—'),
  pct = (x, n) => (n ? Math.round((x / n) * 100) + '%' : '—')
function group(a, f) {
  let g = new Map()
  for (let x of a) {
    let k = f(x)
    if (k !== undefined && k !== '') g.set(k, (g.get(k) || 0) + 1)
  }
  return [...g].sort((a, b) => b[1] - a[1])
}
function totals(a) {
  return new Map(group(a, (r) => key(r.timestamp)))
}
function color(n) {
  return n
    ? 'background:color-mix(in srgb,var(--green) ' +
        Math.min(100, 20 + n * 20) +
        '%,var(--paper));color:' +
        (n > 2 ? 'var(--paper)' : 'var(--ink)')
    : ''
}
function choose(t) {
  sel = t
  annual = false
  render()
}
function move(n) {
  sel = Math.min(today, first(sel, n * (annual ? 12 : 1)))
  render()
}
function calendar() {
  let a = first(sel),
    y = year(sel),
    d = totals(cover ? [] : R),
    end = first(sel, 1),
    list = count(sel, sel)
  let top = title(
    cover ? '日历' : '记录日历',
    cover
      ? key(today)
      : annual
        ? count(yearStart(y), shift(yearStart(y + 1), -1)).length + ' 条记录'
        : count(a, shift(end, -1)).length +
          ' 条记录 · ' +
          new Set(count(a, shift(end, -1)).map((r) => key(r.timestamp))).size +
          ' 天',
    cover ? round('go(0)', 'close') : btn('annual=!annual;render()', annual ? '月视图' : '全年热力图'),
  )
  let head = row(
    round('move(-1)', 'prev'),
    '<h2>' +
      y +
      ' 年 ' +
      (annual ? '' : month(sel) + 1 + ' 月') +
      '</h2>' +
      (end <= today && (!annual || year(today) > y)
        ? round('move(1)', 'next')
        : '<div style="width:40px"></div>'),
  )
  function cell(t) {
    let n = d.get(key(t)) || 0
    return (
      '<button aria-label="' +
      key(t) +
      ' ' +
      n +
      '次" style="' +
      color(n) +
      '" class="day ' +
      (t === sel ? 'chosen' : '') +
      '" ' +
      (t > today ? 'disabled' : 'onclick="choose(' + t + ')"') +
      '>' +
      (annual ? '' : date(t).getDate()) +
      '</button>'
    )
  }
  let cal = annual
    ? '<p class="sub">从 1 月起向右滑动 · 双指缩放</p><div class="heat" style="touch-action:pan-x;grid-auto-columns:' +
      zoom +
      'px">' +
      '<b></b>'.repeat(wd(yearStart(y))) +
      rangeDays(yearStart(y), days(yearStart(y), yearStart(y + 1)) - 1)
        .map(cell)
        .join('') +
      '</div>' +
      row(btn('scaleHeat(-2)', '−'), btn('scaleHeat(2)', '＋'))
    : '<div class="grid">' +
      [...week].map((s) => '<small>' + s + '</small>').join('') +
      '<b></b>'.repeat(wd(a)) +
      rangeDays(a, days(a, end) - 1)
        .map(cell)
        .join('') +
      '</div>'
  return (
    top +
    card(
      '<div class="stack" id="month">' +
        head +
        cal +
        (cover
          ? ''
          : row(
              '<span class="sub">少 ' +
                [0, 1, 2, 3, 4]
                  .map(
                    (n) =>
                      '<i style="display:inline-block;width:13px;height:13px;border-radius:4px;' +
                      (n ? color(n) : 'background:var(--bg)') +
                      '"></i>',
                  )
                  .join(' ') +
                ' 多</span>',
              btn('choose(today)', '今天', ''),
            )) +
        '</div>',
    ) +
    (cover
      ? ''
      : annual
        ? line('art(3)', '保存年度热力图', '可在预览中隐藏文字')
        : card(
            row(
              '<h2>' + md(sel) + ' · ' + list.length + ' 条</h2>',
              btn('edit(-1,' + (sel === today ? 'Date.now()' : sel + 43200000) + ')', '＋ 补记'),
            ) +
              (list.length
                ? list
                    .map((r) =>
                      line(
                        'edit(' + R.indexOf(r) + ')',
                        '<b>' + hm(r.timestamp) + '</b>　' + (moods[r.mood] || '未选心情'),
                        esc([...(r.tags || []), r.note].filter(Boolean).join(' · ')),
                      ),
                    )
                    .join('')
                : '<p class="sub" style="padding:22px 0">这一天没有记录</p>'),
          ))
  )
}
function scaleHeat(n) {
  zoom = Math.max(6, Math.min(32, zoom + n))
  $('.heat').style.gridAutoColumns = zoom + 'px'
}
let startTouch, distance
main.addEventListener('touchstart', (e) => {
  let [a, b] = e.touches
  startTouch = a
  distance = b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0
})
main.addEventListener('touchmove', (e) => {
  if (page === 1 && annual && e.touches.length === 2) {
    let [a, b] = e.touches,
      d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    if (Math.abs(d - distance) > 6) {
      scaleHeat(d > distance ? 1 : -1)
      distance = d
    }
  }
})
main.addEventListener('touchend', (e) => {
  if (!startTouch || distance) return
  let t = e.changedTouches[0],
    x = t.clientX - startTouch.clientX,
    y = t.clientY - startTouch.clientY
  if (page === 4 && Math.abs(y) > 55) turn(y < 0 ? 1 : -1)
  if (page === 1 && !annual && Math.abs(x) > 65 && Math.abs(x) > Math.abs(y)) move(x < 0 ? 1 : -1)
})
function bars(data, trend = false) {
  let n = data.length,
    max = Math.max(1, ...data.map((x) => x[1])),
    w = Math.max(280, n * 22),
    step = w / n,
    pts = []
  let body = data
    .map(([label, v], i) => {
      let x = (i + 0.5) * step,
        h = (v * 76) / max,
        width = Math.min(19, step * 0.48)
      pts.push(
        x +
          ',' +
          (94 -
            ((sum(data.slice(Math.max(i - 6, 0), i + 1).map((a) => a[1])) / Math.min(i + 1, 7)) * 76) /
              max),
      )
      return (
        '<rect x="' +
        (x - width / 2) +
        '" y="' +
        (94 - Math.max(4, h)) +
        '" width="' +
        width +
        '" height="' +
        Math.max(4, h) +
        '" rx="' +
        Math.min(6, width / 2) +
        '" fill="' +
        (!v ? 'var(--tint)' : i === n - 1 ? 'var(--gold)' : 'var(--green)') +
        '"/><text x="' +
        x +
        '" y="114">' +
        label +
        '</text>' +
        (v ? '<text x="' + x + '" y="' + (87 - h) + '">' + v + '</text>' : '')
      )
    })
    .join('')
  return (
    '<div class="chart" style="overflow:auto;margin-top:10px"><svg style="min-width:' +
    w +
    'px" viewBox="0 0 ' +
    w +
    ' 120" text-anchor="middle" font-size="11" fill="var(--dim)"><path stroke="var(--line)" stroke-dasharray="3 4" d="M0 30H' +
    w +
    'M0 62H' +
    w +
    '"/>' +
    body +
    (trend
      ? '<polyline points="' + pts.join(' ') + '" fill="none" stroke="var(--gold)" stroke-width="2"/>'
      : '') +
    '</svg></div>'
  )
}
const ranges = ['7 天', '30 天', '本月', '3 个月', '今年', '全部', '自选']
function period(i = range) {
  let d = date(today)
  d.setMonth(month(today) - 3, 1)
  d.setDate(Math.min(date(today).getDate(), date(first(+d, 1) - 1).getDate()))
  return i === 6 && custom.length
    ? custom
    : [
        [
          shift(today, -6),
          shift(today, -29),
          first(today),
          shift(+d, 1),
          yearStart(year(today)),
          R.length ? mid(key(R[0].timestamp)) : today,
        ][i] ?? today,
        today,
      ]
}
function tabs(a, i, f) {
  return (
    '<div class="tabs">' +
    a.map((x, j) => btn(f + '(' + j + ')', x, j === i ? 'active' : '')).join('') +
    '</div>'
  )
}
function setRange(i) {
  if (i === 6) return dates(0)
  range = i
  P.range = i
  compare = []
  save()
  render()
}
function dates(mode) {
  let [a, b] = period()
  sheet(
    mode === 1 ? '对比区间' : '选择日期',
    '<label>从<input type="date" id="from" value="' +
      key(a) +
      '" max="' +
      key(today) +
      '"></label><label>至<input type="date" id="to" value="' +
      key(b) +
      '" max="' +
      key(today) +
      '"></label>' +
      btn('applyDates(' + mode + ')', '确定', 'primary'),
  )
}
function applyDates(mode) {
  let a = mid($('#from').value),
    b = mid($('#to').value)
  if (!(a <= b && b <= today && year(a) >= 1900)) return alert('请选择有效区间')
  modal.close()
  if (mode === 2) return report(a, b)
  if (mode) compare = [a, b]
  else {
    range = 6
    custom = [a, b]
    compare = []
  }
  render()
}
function gaps(a) {
  return a.slice(1).map((r, i) => (r.timestamp - a[i].timestamp) / day)
}
function metrics(a) {
  let g = gaps(a).sort((a, b) => a - b),
    i = Math.floor(g.length / 2)
  return [
    avg(g),
    avg(g.slice(Math.max(0, i - (g.length % 2 ? 0 : 1)), i + 1)),
    g.length ? +g.at(-1).toFixed(1) : '—',
  ]
}
function insight(a) {
  if (a.length < 5) return '近段时间的记录还比较少，积累 5 条后再看看分布。'
  let [i, n] = group(a, (r) => Math.floor(date(r.timestamp).getHours() / 4))[0]
  return (
    '这 ' +
    a.length +
    ' 条记录里，有 ' +
    n +
    ' 条在 ' +
    pad(i * 4) +
    ':00 到 ' +
    pad(i * 4 + 3) +
    ':59 之间，占 ' +
    pct(n, a.length) +
    '。'
  )
}
function distribution(s, a) {
  let max = Math.max(1, ...a.map((x) => x[1]))
  return card(
    '<h2>' +
      s +
      '</h2>' +
      (a.length
        ? a
            .map(
              ([x, n]) =>
                '<div class="row" style="margin-top:13px"><span style="width:28%;overflow-wrap:anywhere">' +
                esc(x) +
                '</span><div style="flex:1;background:var(--bg);border-radius:5px"><div style="height:8px;border-radius:5px;background:var(--green);width:' +
                (n * 100) / max +
                '%"></div></div><small style="min-width:22px;text-align:right">' +
                n +
                '</small></div>',
            )
            .join('')
        : '<small>暂无数据</small>'),
  )
}
function dial(a) {
  let hours = Array.from(
      { length: 24 },
      (_, i) => a.filter((r) => date(r.timestamp).getHours() === i).length,
    ),
    max = Math.max(...hours)
  return card(
    '<h2>24 小时分布</h2><svg viewBox="-114 -110 228 220">' +
      hours
        .map(
          (n, i) =>
            '<path transform="rotate(' +
            i * 15 +
            ')" stroke="' +
            (n === max ? 'var(--gold)' : n ? 'var(--green)' : 'var(--tint)') +
            '" stroke-width="8" stroke-linecap="round" d="M0 -49V-' +
            (52 + (29 * n) / max) +
            '"/>',
        )
        .join('') +
      '<g fill="currentColor" text-anchor="middle" font-size="10"><text y="-94">00</text><text y="102">12</text><text x="-97" y="4">18</text><text x="97" y="4">06</text><text font-size="18" y="0">' +
      pad(hours.indexOf(max)) +
      ':00</text><text y="19">峰值时段</text></g></svg>' +
      insight(a),
  )
}
function changeBucket(i) {
  bucket = i
  render()
}
function trendChart(a, b, list) {
  let unit = bucket || (days(a, b) <= 31 ? 1 : days(a, b) <= 120 ? 2 : days(a, b) <= 730 ? 3 : 4),
    data = [],
    d = totals(list)
  for (let t = a; t <= b; ) {
    let next = [0, shift(t, 1), shift(t, 7), first(t, 1), yearStart(year(t) + 1)][unit],
      v = 0
    for (let u = t; u < next && u <= b; u = shift(u, 1)) v += d.get(key(u)) || 0
    data.push([
      unit < 3 ? date(t).getDate() + (unit === 2 ? '日' : '') : unit === 3 ? month(t) + 1 + '月' : year(t),
      v,
    ])
    t = next
  }
  return card(
    '<h2>频率趋势</h2>' +
      tabs(['自动', '日', '周', '月', '年'], bucket, 'changeBucket') +
      (data.length > 730 ? '<small>请缩短日期范围或换用更大的时间单位</small>' : bars(data, true)) +
      '<small>左右滑动查看 · 金线为最近至多 7 个分组的移动平均 · 按' +
      ['', '日', '周', '月', '年'][unit] +
      '统计</small>',
  )
}
function streak(list) {
  let t = totals(list),
    longest = 0,
    current = 0,
    prev
  for (let k of t.keys()) {
    let d = mid(k)
    current = prev !== undefined && shift(prev, 1) === d ? current + 1 : 1
    prev = d
    longest = Math.max(longest, current)
  }
  return [prev === today ? current : 0, longest]
}
function stats() {
  let [a, b] = period(),
    list = count(a, b),
    n = list.length,
    len = days(a, b),
    [x, y] = compare.length ? compare : [shift(a, -len), shift(a, -1)],
    old = count(x, y).length,
    g = gaps(list)
  return (
    title(
      fun('统计洞察', '大数据不会骗人'),
      key(a) + ' — ' + key(b),
      btn('reports()', icon('book', 16) + ' 报告'),
    ) +
    tabs(ranges, range, 'setRange') +
    card(
      row(
        '<div><small>区间记录</small><span class="num" style="font-size:40px">' + n + '</span> 次</div>',
        btn(
          'dates(1)',
          '对比 ' +
            old +
            ' 次 ' +
            (old ? (n - old > 0 ? '+' : '') + pct(n - old, old) : '') +
            icon('down', 14),
        ),
      ) +
        '<small>对比区间　' +
        key(x) +
        ' 至 ' +
        key(y) +
        '</small><hr style="border:0;border-top:1px solid var(--line);margin:16px 0">' +
        trio([
          ['记录天数', totals(list).size],
          ['折合每周', +((n * 7) / len).toFixed(1)],
          ['日均', +(n / len).toFixed(2)],
        ]),
    ) +
    (n
      ? trendChart(a, b, list) +
        card(
          '<h2>记录间隔 · 天</h2><br>' +
            trio(metrics(list).map((v, i) => [['平均', '中位数', '最长'][i], v])),
        ) +
        card(
          '<h2>全部记录</h2><br>' +
            trio([
              ['累计次数', R.length],
              ['连续至今', streak(R)[0] + '天'],
              ['最长连续', streak(R)[1] + '天'],
            ]),
        ) +
        card('<h2>时间印记</h2>' + highlightView(list)) +
        dial(list) +
        distribution(
          '星期分布',
          [...week].map((w, i) => ['周' + w, list.filter((r) => wd(r.timestamp) === i).length]),
        ) +
        distribution(
          '间隔分布',
          ['< 1 天', '1–2 天', '2–3 天', '3–5 天', '5–7 天', '≥ 7 天'].map((v, i) => [
            v,
            g.filter((x) => x >= [0, 1, 2, 3, 5, 7][i] && x < [1, 2, 3, 5, 7, Infinity][i]).length,
          ]),
        ) +
        distribution(
          '记录前的心情',
          group(list, (r) => moods[r.before]),
        ) +
        distribution(
          '记录后的心情',
          group(list, (r) => moods[r.mood]),
        ) +
        distribution(
          '心情变化',
          group(
            list.filter((r) => moods[r.before] && moods[r.mood]),
            (r) => moods[r.before] + ' → ' + moods[r.mood],
          ),
        ) +
        distribution(
          '标签',
          group(
            list.flatMap((r) => r.tags || []),
            (v) => v,
          ),
        ) +
        distribution(
          '压力',
          group(list, (r) => r.stress),
        ) +
        distribution(
          '睡眠时长',
          group(list, (r) => (r.sleep ? r.sleep + ' 小时' : '')),
        ) +
        card(
          '<h2>当天的记录数与状态</h2><small>仅对有记录且填了状态的日期取日均，按当天第一条填写的值分组。不能据此推断因果。</small>' +
            ['stress', 'sleep']
              .map((k) => {
                let byDay = new Map()
                list.forEach((r) => {
                  if (r[k] && !byDay.has(key(r.timestamp)))
                    byDay.set(
                      key(r.timestamp),
                      k === 'sleep' ? (Number(r.sleep) < 7 ? '少于 7 小时' : '至少 7 小时') : r[k] + '压力',
                    )
                })
                let t = totals(list)
                return [...new Set(byDay.values())]
                  .map((v) => {
                    let dates = [...byDay].filter((p) => p[1] === v)
                    return (
                      '<p>' +
                      esc(v) +
                      ' · ' +
                      dates.length +
                      ' 天 · 日均 ' +
                      avg(dates.map((p) => t.get(p[0]))) +
                      ' 次</p>'
                    )
                  })
                  .join('')
              })
              .join(''),
        )
      : card('这个区间没有记录。'))
  )
}
