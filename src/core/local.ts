import { splitApp } from './split'
import type { Artifact } from '@/core/contracts'

const defaultTitles = {
  ledger: '随手记账本',
  travel: '旅行清单',
  todo: '待办清单',
  habit: '每日打卡',
  timer: '专注计时器',
}

type Kind = keyof typeof defaultTitles
type Settings = {
  kind: Kind
  title: string
  accent: string
  dark: boolean
  total: boolean
  filter: boolean
  notes: boolean
  minutes: number
}

function appKind(text: string): Kind | undefined {
  if (/记[账帐]|[账帐]本|[账帐]单|支出|花销|开销|消费记录|expense/i.test(text)) return 'ledger'
  if (/番茄|计时|倒数|专注|pomodoro|timer/i.test(text)) return 'timer'
  if (/打卡|习惯|habit/i.test(text)) return 'habit'
  if (/旅行|出游|行李|出差|出行|打包清单|旅游|packing/i.test(text)) return 'travel'
  if (/待办|任务|清单|待做|to[- ]?do|checklist/i.test(text)) return 'todo'
}

function findTitle(text: string, editing: boolean) {
  const named =
    /(?:(?:标题|名字|名称|题目)\s*(?:请|帮我)?(?:设置|改|设|换|写|更改|调整|定|取)?(?:为|成|作|做|是|叫|用|[:：]|\s)|(?:取名|起名|命名|改名|叫做|名叫|叫)(?:为|成|作|做|是|叫)?)\s*/.exec(
      text,
    )
  const rest = named
    ? text.slice(named.index + named[0].length)
    : text.replace(/^(?:请)?(?:做|生成|创建|写)(?:一)?个\s*/, '')
  const quoted = rest.match(/^[「《“"'【]([^」》”"'】\n]+)[」》”"'】]/)
  let name =
    quoted?.[1] ??
    (named && rest.split(/[,，。！；;、\n]|(?:并且?|然后|再)(?:把|将|加|改|换|设|增|用|开启|切换)/)[0])
  // Only drop the app descriptor in phrases such as “做一个叫随手记的记账本”.
  if (name && named && !quoted && !editing && !appKind(text.slice(0, named.index))) {
    name = name.replace(
      /的(?:中文)?(?:记账本|账本|打卡工具|习惯打卡|待办清单|旅行清单|番茄钟|专注计时器|计时器|清单|小工具|应用)$/,
      '',
    )
  }
  if (name && name.trim().length > 30) throw new Error('请把标题缩短到 30 个字以内。')
  return name?.trim()
}

const colors: Record<string, string> = {
  蓝: '#3768e5',
  绿: '#13815d',
  青: '#047f88',
  紫: '#7c51d8',
  粉: '#e06198',
  红: '#d63a34',
  黄: '#f3c443',
  橙: '#ff702d',
  黑: '#242420',
  白: '#ffffff',
}
function findAccent(text: string) {
  const hex = text.match(/#([\da-f]{6}|[\da-f]{3})(?![\da-f])/i)?.[1]
  if (hex) return '#' + (hex.length === 3 ? hex.replace(/./g, '$&$&') : hex).toLowerCase()
  const match =
    text.match(/([蓝绿青紫粉红黄橙黑白])(?:色|系|调)/) ??
    text.match(/(?:主色|配色|颜色|主题|换成|改成|改为|用)[^，。\n]{0,5}?([蓝绿青紫粉红黄橙黑白])/)
  return match && colors[match[1]]
}

// Keep the options on the version itself so branching from an older version works offline.
// Decode only our fixed vocabulary. Never evaluate or splice in code from a prior version.
function previous(base: Artifact): Settings {
  const match = base.html.match(
    /^<main data-local="(ledger|travel|todo|habit|timer) (#[a-f0-9]{6}) ([01]{4}) (\d{1,3})">/,
  )
  if (!match) throw new Error('本地模式只能修改本地生成的版本。请切回原来的生成模式，或新建一个项目。')
  const [, kind, accent, bits, minutes] = match
  return {
    kind: kind as Kind,
    title: base.title,
    accent,
    minutes: Number(minutes),
    dark: bits[0] === '1',
    total: bits[1] === '1',
    filter: bits[2] === '1',
    notes: bits[3] === '1',
  }
}

function options(prompt: string, base: Artifact | null): Settings {
  const old = base && previous(base)
  const title = findTitle(prompt, !!base)
  const text = title ? prompt.replace(title, '') : prompt
  const kind = old?.kind ?? appKind(text) ?? appKind(prompt)
  if (
    !kind ||
    /联网|天气|地图|同步到|支付|转账|登[陆录]|注册|云端|导出|排行榜|图表|饼图|柱状图|折线图|二维码|调用接口|收入|收支|预算|搜索|查询|提醒|秒钟|休息|铃声/.test(
      text,
    )
  ) {
    throw new Error(
      '本地模式支持记账本、旅行清单、待办、习惯打卡和专注计时器。请简化需求，或切换生成模式。',
    )
  }
  const minutes = text.match(/(-?\d+(?:\.\d+)?)\s*(?:分钟|分(?:钟)?的|min)/i)?.[1]
  if (kind === 'timer' && minutes && (!Number.isInteger(+minutes) || +minutes < 1 || +minutes > 180)) {
    throw new Error('请设置 1 到 180 分钟之间的整数时长。')
  }
  function feature(pattern: RegExp, before = false) {
    const match = pattern.exec(text)
    if (!match) return before
    return !/(?:删掉|删除|去掉|隐藏|取消|移除|关闭|不要|不需要|不用)[^，。\n]{0,6}$/.test(
      text.slice(0, match.index),
    )
  }
  const next: Settings = {
    kind,
    title: title || old?.title || defaultTitles[kind],
    accent: findAccent(text) || old?.accent || colors.橙,
    dark: /浅色|亮色|明亮|白天|日间|关闭深色|取消深色/.test(text)
      ? false
      : /深色|暗色|暗黑|深黑|夜间|黑夜|dark/i.test(text) || !!old?.dark,
    minutes: kind === 'timer' && minutes ? +minutes : (old?.minutes ?? 25),
    total:
      kind === 'ledger' &&
      feature(
        /合计|汇总|总计|总支出|总开销|总金额|累计|总额|总和|求和|统计|一共|加总|加起来/,
        old?.total,
      ),
    filter:
      kind !== 'timer' && feature(/筛选|过滤|只看|只显|未完成|未打卡|未勾选|全部和已完成/, old?.filter),
    notes: kind === 'ledger' && feature(/备注|附言/, old?.notes),
  }
  if (old && (Object.keys(next) as (keyof Settings)[]).every((key) => old[key] === next[key])) {
    const hint =
      kind === 'timer'
        ? '调整分钟数'
        : kind === 'ledger'
          ? '增加总支出、备注或分类筛选'
          : '增加未完成筛选'
    throw new Error('这条指令没有产生可用的改动。可以试试' + hint + '，也可以改标题、主色或切换深浅色。')
  }
  return next
}

function escapeText(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const paths = {
  ledger:
    'M19 9V5a2 2 0 0 0-2-2L5 5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7m18 6h-5a2 2 0 0 0 0 4h5',
  travel: 'M3 19 21 3l-6 18-4-7ZM11 14 21 3',
  todo: 'M9 5h12M9 12h12M9 19h12M2 5l1 1 2-2M2 12l1 1 2-2M2 19l1 1 2-2',
  habit: 'M12 21C6 21 3 17 3 11c6 0 9 3 9 10Zm0 0C12 11 14 5 21 3c0 8-2 12-8 13',
  timer: 'M9 2h6M12 2v3m7 2 2-2M12 9v5l3 2M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  add: 'M12 5v14M5 12h14',
  remove: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  check: 'm5 12 5 5L20 7',
  reset: 'M4 11a8 8 0 1 1 1 6M4 4v7h7',
}
function icon(key: keyof typeof paths) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`
}

type View = Pick<Artifact, 'fields' | 'summary' | 'js' | 'html' | 'css'>

// The host runs the returned JavaScript as plain text. Keep it readable in the source tab.
const byId = `const byId = id => document.getElementById(id);
function showDate() {
  byId("today").textContent = new Date().toLocaleDateString("zh-CN", {
    month: "long", day: "numeric", weekday: "short"
  });
}
showDate();`

function recordsScript(filter: boolean) {
  return `${byId}
const nameInput = byId("entry");
const addButton = byId("add");
const message = byId("error");
const list = byId("items");
let busy = false;

async function save(write, added = false) {
  if (busy) return;
  busy = true;
  message.textContent = "";
  const inputs = document.querySelectorAll("#composer input, #composer select, #composer button");
  inputs.forEach(node => node.disabled = true);
  try {
    const records = await write();
    if (added) {
      inputs.forEach(node => {
        if (node.tagName === "INPUT") node.value = "";
      });
      ${filter ? 'byId("filter").value = "";' : ''}
    }
    render(records);
  } catch {
    message.textContent = "保存失败，输入内容已保留。请重试。";
  } finally {
    busy = false;
    inputs.forEach(node => node.disabled = false);
    if (added) nameInput.focus();
  }
}

function rowFor(entry) {
  const row = byId("row").content.firstElementChild.cloneNode(true);
  row.querySelector(".label").textContent = entry.name;
  const remove = row.querySelector(".remove");
  remove.setAttribute("aria-label", "删除" + entry.name);
  remove.addEventListener("click", () => save(() => api.remove(entry.id)));
  return row;
}

function emptyState(records, shown) {
  byId("empty").hidden = shown > 0;
  list.hidden = !shown;
  byId("empty-title").textContent = records.length ? "没有符合条件的记录" : byId("empty").dataset.label;
  byId("tip").hidden = records.length > 0;
}

addButton.addEventListener("click", () => {
  const name = nameInput.value.trim();
  if (!name) {
    message.textContent = "请输入" + nameInput.getAttribute("aria-label") + "。";
    nameInput.focus();
    return;
  }
  add(name);
});
byId("composer").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.isComposing && e.target.tagName === "INPUT") addButton.click();
});
${filter ? 'byId("filter").addEventListener("change", () => render(api.records));' : ''}`
}

function recordsHtml(
  kind: Kind,
  composer: string,
  heading: string,
  filter: string,
  row: string,
  empty: string,
  tip: string,
) {
  return `
  <div class="card">
    <div id="composer">${composer}</div>
    <p id="error" role="alert"></p>
  </div>
  <section>
    <div class="section-head">
      <h2>${heading}</h2>
      ${filter}
    </div>
    <ul id="items"></ul>
    <div id="empty" data-label="${empty}">
      <div class="stamp">${icon(kind)}</div>
      <strong id="empty-title">${empty}</strong>
      <p id="tip">${tip}</p>
    </div>
  </section>
  <template id="row">
    <li>
      ${row}
      <button class="remove" type="button" title="删除">${icon('remove')}</button>
    </li>
  </template>`
}

function ledger({ total, notes, filter }: Settings): View {
  const categories = ['其他', '餐饮', '交通', '购物', '居家', '娱乐', '旅行']
    .map((label) => `<option>${label}</option>`)
    .join('')
  const composer = `
      <label class="name">项目<input id="entry" aria-label="项目" maxlength="60" placeholder="例如，咖啡"></label>
      <label>金额（元）<input id="amount" aria-label="金额" inputmode="decimal" maxlength="11" placeholder="0.00"></label>
      <label>分类<select id="category" aria-label="分类">${categories}</select></label>
      ${notes ? '<label class="note">备注<input id="note" maxlength="80" placeholder="选填"></label>' : ''}
      <button id="add" type="button">${icon('add')}记一笔</button>`
  const categoryFilter = filter
    ? `<select id="filter" aria-label="分类筛选"><option value="">全部分类</option>${categories}</select>`
    : ''
  const row = `<span class="tag"></span>
      <div class="details"><strong class="label"></strong>${notes ? '<small class="memo"></small>' : ''}</div>
      <strong class="amount"></strong>`
  return {
    fields: [
      { key: 'name', type: 'string', unit: '' },
      { key: 'amountCents', type: 'number', unit: '分' },
      { key: 'category', type: 'string', unit: '' },
      { key: 'note', type: 'string', unit: '' },
    ],
    summary: `按项目、金额和分类记账${notes ? '，可填写备注' : ''}，支持删除${total ? '、实时汇总支出' : ''}${filter ? '、按分类筛选' : ''}。`,
    html:
      (total
        ? `
  <div class="bill">
    <div><span>总支出</span><strong id="total" aria-live="polite"></strong></div>
    <div class="coin" aria-hidden="true">¥</div>
  </div>`
        : '') +
      recordsHtml(
        'ledger',
        composer,
        '支出明细 <small id="count"></small>',
        categoryFilter,
        row,
        '还没有支出记录',
        '试着记下一杯咖啡的花费',
      ),
    css: `
#composer { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,.8fr) auto; align-items:end; }
.note { grid-column:1/-1; grid-row:2; }
.tag { font-size:12px; border-radius:7px; padding:5px 8px; color:var(--ink); background:var(--tint); }
.memo { display:block; margin-top:4px; }
.amount { font-size:17px; letter-spacing:-.3px; overflow-wrap:anywhere; max-width:42%; }
${
  total
    ? `.bill { display:flex; justify-content:space-between; align-items:center; padding:22px 26px; border-radius:18px; background:#252521; color:#fffaf2; margin-bottom:14px; }
.bill span { color:#d7d3cb; font-size:13px; }
#total { display:block; font-size:clamp(32px,7vw,46px); line-height:1.22; letter-spacing:-1.5px; overflow-wrap:anywhere; }
.coin { background:var(--accent); color:var(--button-text); flex:none; width:52px; height:52px; display:grid; place-items:center; border-radius:50%; font:700 29px Georgia,serif; transform:rotate(14deg); box-shadow:-5px 4px 0 color-mix(in srgb,var(--accent) 60%,#555); }`
    : ''
}
@container(max-width:600px) {
  #composer { grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
  .note { grid-row:auto; }
  .note + button { grid-column:1/-1; }
}
@container(max-width:370px) { .tag { padding:4px; } .amount { font-size:15px; } .coin { display:none; } }`,
    js: String.raw`${recordsScript(filter)}

function money(cents) {
  return "¥" + (cents / 100).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function add(name) {
  const input = byId("amount");
  const text = input.value.trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(text) || Number(text) <= 0) {
    message.textContent = "请输入大于 0 的金额，最多 8 位整数、2 位小数。";
    input.focus();
    return;
  }
  const amountCents = Math.round(Number(text) * 100);
  const category = byId("category").value;
  const note = ${notes ? 'byId("note").value.trim()' : '""'};
  save(() => api.add({ name, amountCents, category, note }), true);
}

function render(records) {
  ${total ? 'byId("total").textContent = money(records.reduce((sum, entry) => sum + entry.amountCents, 0));' : ''}
  ${filter ? 'const category = byId("filter").value;' : ''}
  const shown = records.filter(entry => ${filter ? '!category || entry.category === category' : 'true'}).reverse();
  byId("count").textContent = shown.length + " 笔";
  list.replaceChildren();
  for (const entry of shown) {
    const row = rowFor(entry);
    row.querySelector(".amount").textContent = money(entry.amountCents);
    row.querySelector(".tag").textContent = entry.category;
    ${notes ? 'row.querySelector(".memo").textContent = entry.note;' : ''}
    list.append(row);
  }
  emptyState(records, shown.length);
}
render(api.records);`,
  }
}

function checklist({ kind, filter }: Settings): View {
  const habit = kind === 'habit'
  const travel = kind === 'travel'
  const item = habit ? '习惯' : travel ? '物品' : '任务'
  const example = habit ? '每天阅读 20 分钟' : travel ? '护照、充电器' : '整理桌面'
  const composer = `
      <input id="entry" aria-label="${item}名称" maxlength="80" placeholder="添加${item}，例如${example}">
      <button id="add" type="button">${icon('add')}添加</button>`
  const selector = filter
    ? `<select id="filter" aria-label="筛选状态">
        <option value="">全部</option>
        <option value="pending">${habit ? '未打卡' : '未完成'}</option>
        <option value="done">${habit ? '已打卡' : '已完成'}</option>
      </select>`
    : ''
  const row = `<label class="check">
        <input type="checkbox">
        <span>${icon('check')}</span>
        <strong class="label"></strong>
      </label>
      ${habit ? '<small class="streak"></small>' : ''}`
  return {
    fields: [
      { key: 'name', type: 'string', unit: '' },
      ...(habit
        ? ['lastDay', 'streak', 'priorDay', 'priorStreak'].map((key) => ({
            key,
            type: 'number' as const,
            unit: '天',
          }))
        : [{ key: 'done', type: 'boolean' as const, unit: '' }]),
    ],
    summary: `可添加、删除${item}，${habit ? '按当天日期打卡并计算连续天数' : '勾选完成后更新进度'}${filter ? '，支持按状态筛选' : ''}。`,
    html:
      `
  <div class="progress">
    <span>${habit ? '今日打卡' : travel ? '已备齐' : '已完成'}</span>
    <strong id="count" aria-live="polite"></strong>
    <div class="track"><div id="bar"></div></div>
  </div>` +
      recordsHtml(
        kind,
        composer,
        habit ? '我的习惯' : travel ? '随行物品' : '任务列表',
        selector,
        row,
        '还没有' + item,
        habit
          ? '从一个能坚持的小习惯开始'
          : travel
            ? '先把最重要的证件加进来吧'
            : '写下今天想完成的第一件事',
      ),
    css: `
.progress { display:flex; gap:10px; align-items:center; font-size:13px; color:var(--muted); margin-bottom:20px; }
#count { color:var(--ink); }
.track { flex:1; height:7px; background:var(--line); border-radius:8px; overflow:hidden; }
#bar { height:100%; background:var(--accent); transition:width .2s ease; }
.check { position:relative; display:flex; align-items:center; flex:1; min-width:0; cursor:pointer; gap:12px; color:var(--ink); min-height:44px; }
.check input { position:absolute; width:22px; height:22px; margin:0; opacity:0; cursor:pointer; }
.check span { flex:none; display:grid; place-items:center; width:22px; height:22px; border:1.5px solid var(--muted); border-radius:${habit ? '50%' : '7px'}; color:transparent; }
.check input:checked + span { color:var(--button-text); background:var(--accent); border-color:var(--accent); }
.check input:focus-visible + span { outline:2px solid var(--ink); outline-offset:3px; }
.check input:checked ~ strong { color:var(--muted); ${habit ? '' : 'text-decoration:line-through;'} }
.streak { flex:none; }`,
    js: `${recordsScript(filter)}

${
  habit
    ? `// Compute calendar days in local time, including daylight-saving changes.
function today() {
  const date = new Date();
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

function add(name) {
  save(() => api.add({ name, lastDay: 0, streak: 0, priorDay: 0, priorStreak: 0 }), true);
}

function change(entry, checked) {
  const day = today();
  if (!checked && entry.lastDay !== day) return render(api.records);
  const patch = checked ? {
    lastDay: day,
    streak: entry.lastDay === day - 1 ? entry.streak + 1 : 1,
    priorDay: entry.lastDay,
    priorStreak: entry.streak
  } : { lastDay: entry.priorDay, streak: entry.priorStreak };
  save(() => api.update(entry.id, patch));
}

let renderedDay = today();
setInterval(() => {
  if (today() !== renderedDay) {
    showDate();
    render(api.records);
  }
}, 30000);`
    : `function add(name) {
  save(() => api.add({ name, done: false }), true);
}

function change(entry, done) {
  save(() => api.update(entry.id, { done }));
}`
}

function render(records) {
  ${habit ? 'renderedDay = today();' : ''}
  const done = entry => ${habit ? 'entry.lastDay === renderedDay' : 'entry.done'};
  const complete = records.filter(done).length;
  byId("count").textContent = complete + " / " + records.length;
  byId("bar").style.width = (complete * 100 / (records.length || 1)) + "%";
  ${filter ? 'const state = byId("filter").value;' : ''}
  list.replaceChildren();
  for (const entry of records) {
    ${filter ? 'if (state && done(entry) !== (state === "done")) continue;' : ''}
    const row = rowFor(entry);
    const check = row.querySelector("input");
    check.checked = done(entry);
    check.addEventListener("change", () => {
      const checked = check.checked;
      check.checked = done(entry);
      if (!busy) change(entry, checked);
    });
    ${
      habit
        ? `const count = entry.lastDay >= renderedDay - 1 ? entry.streak : 0;
    row.querySelector(".streak").textContent = count ? "连续 " + count + " 天" : "待打卡";`
        : ''
    }
    list.append(row);
  }
  emptyState(records, list.childElementCount);
}
render(api.records);`,
  }
}

function timer(minutes: number): View {
  return {
    fields: [],
    summary: `每轮专注 ${minutes} 分钟，可暂停、继续和重置。刷新页面后从头开始。`,
    html: `
  <section class="card focus">
    <div class="dial">
      <svg aria-hidden="true" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54"/>
        <circle id="arc" cx="60" cy="60" r="54" pathLength="100"/>
        <circle cx="60" cy="60" r="47" class="ticks"/>
      </svg>
      <div>
        <strong id="clock" role="timer"></strong>
        <p role="status" id="status">准备专注</p>
      </div>
    </div>
    <div class="controls">
      <button type="button" id="start">开始专注</button>
      <button type="button" id="reset">${icon('reset')}重置</button>
    </div>
  </section>`,
    css: `
.focus { display:grid; justify-items:center; padding:clamp(22px,6vw,40px) 12px; }
.dial { position:relative; display:grid; place-items:center; width:min(92%,300px,56vh); aspect-ratio:1; text-align:center; }
.dial svg { position:absolute; inset:0; width:100%; height:100%; transform:rotate(-90deg); stroke-width:4; stroke:var(--line); }
#arc { stroke:var(--accent); stroke-dasharray:100; }
.ticks { stroke-width:1.8; stroke-linecap:butt; stroke-dasharray:.55 4.372; stroke:var(--muted); opacity:.45; }
#clock { font-size:clamp(28px,min(12vw,10vh),58px); letter-spacing:-2px; }
#status { color:var(--muted); font-size:14px; margin:4px 0 0; }
.controls { display:flex; gap:12px; margin-top:26px; }
#start { min-width:115px; }
#reset { background:var(--line); color:var(--ink); }`,
    js: `${byId}
const duration = ${minutes} * 60000;
const start = byId("start");
const statusText = byId("status");
let remaining = duration;
let endTime = 0;
let interval = null;

function render() {
  const seconds = Math.ceil(remaining / 1000);
  const pad = n => String(n).padStart(2, "0");
  byId("clock").textContent = pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
  byId("arc").style.strokeDashoffset = 100 - 100 * remaining / duration;
}

function tick() {
  remaining = Math.max(0, endTime - Date.now());
  if (!remaining) {
    clearInterval(interval);
    interval = null;
    start.textContent = "再来一轮";
    statusText.textContent = "已完成，休息一下";
  }
  render();
}

start.addEventListener("click", () => {
  if (interval !== null) {
    tick();
    if (!remaining) return;
    clearInterval(interval);
    interval = null;
    start.textContent = "继续";
    statusText.textContent = "已暂停";
  } else {
    if (!remaining) remaining = duration;
    endTime = Date.now() + remaining;
    start.textContent = "暂停";
    statusText.textContent = "专注中";
    interval = setInterval(tick, 200);
    render();
  }
});

byId("reset").addEventListener("click", () => {
  clearInterval(interval);
  interval = null;
  remaining = duration;
  start.textContent = "开始专注";
  statusText.textContent = "准备专注";
  render();
});
render();`,
  }
}

function foreground(accent: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(accent.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? '#171714' : '#fff'
}

function styles({ dark, accent }: Settings) {
  return `:root {
  color-scheme:${dark ? 'dark' : 'light'};
  ${
    dark
      ? `--paper:#1e1e1b; --card:#292924; --ink:#fff9ef;
  --muted:#c1bdb3; --line:#44443e; --danger:#ffa093;`
      : `--paper:#f8f6ef; --card:#fffefa; --ink:#24241f;
  --muted:#706e65; --line:#e5e2d9; --danger:#b32920;`
  }
  --accent:${accent};
  --button-text:${foreground(accent)};
  --tint:color-mix(in srgb,var(--accent) 15%,var(--card));
}
* { box-sizing:border-box; }
[hidden] { display:none !important; }
body { container-type:inline-size; margin:0; background:var(--paper); color:var(--ink); font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif; font-variant-numeric:tabular-nums; }
main { max-width:740px; margin:auto; padding:clamp(24px,6vw,54px) clamp(14px,4.5vw,32px); }
header, .section-head, li, #composer, button { display:flex; align-items:center; gap:12px; }
header { margin-bottom:26px; flex-wrap:wrap; }
h1, h2, p, ul { margin:0; }
h1 { flex:1; font-size:clamp(22px,4.5vw,30px); line-height:1.25; letter-spacing:-.5px; overflow-wrap:anywhere; }
h2 { font-size:17px; }
#today, small { font-size:13px; font-weight:500; color:var(--muted); }
#today { margin-left:auto; }
svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.logo, .stamp { flex:none; display:grid; place-items:center; }
.logo { width:40px; height:40px; color:var(--button-text); background:var(--accent); border-radius:13px; transform:rotate(-5deg); }
.logo svg { width:23px; height:23px; }
.card, ul { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:clamp(14px,3.3vw,22px); box-shadow:0 4px 14px #312b1c05; }
label { display:grid; gap:6px; font-size:13px; color:var(--muted); min-width:0; }
button, input, select { font:inherit; font-size:15px; color:var(--ink); border-radius:10px; min-height:44px; min-width:0; }
input, select { background:var(--paper); border:1px solid var(--line); padding:9px 11px; width:100%; }
input::placeholder { color:var(--muted); opacity:.84; }
select, button { cursor:pointer; }
button { flex:none; border:0; padding:0 16px; gap:6px; justify-content:center; font-weight:650; background:var(--accent); color:var(--button-text); transition:filter .14s; }
button:disabled { cursor:wait; opacity:.6; }
button:hover { filter:brightness(.93); }
button:active { transform:translateY(1px); }
:focus-visible { outline:2px solid var(--ink); outline-offset:2px; }
#error:not(:empty) { margin-top:10px; color:var(--danger); font-size:13px; }
.section-head { margin:30px 2px 12px; justify-content:space-between; }
#count { margin-left:4px; }
#filter { width:auto; min-height:36px; padding:5px 8px; font-size:13px; background:var(--card); }
ul { list-style:none; padding-block:0; }
li { min-height:64px; padding:7px 0; }
li + li { border-top:1px solid var(--line); }
.details { flex:1; min-width:0; overflow-wrap:anywhere; }
.label { font-size:15px; font-weight:550; overflow-wrap:anywhere; }
.remove { width:38px; min-height:38px; background:none; color:var(--muted); padding:0; margin-right:-6px; }
.remove:hover { color:var(--danger); background:var(--paper); }
#empty { display:grid; justify-items:center; text-align:center; border:1px dashed var(--line); border-radius:18px; padding:clamp(30px,7vw,54px) 12px; }
#empty p { margin-top:5px; color:var(--muted); font-size:13px; }
.stamp { width:54px; height:54px; margin-bottom:16px; background:var(--tint); color:var(--ink); border-radius:17px; transform:rotate(-8deg); box-shadow:5px 4px 0 var(--line); }
.stamp svg { width:26px; height:26px; }
@container(max-width:480px) {
  main { padding:24px 14px; }
  h1 { font-size:22px; }
  .card, ul { padding-inline:14px; }
  #today { font-size:12px; }
  header { gap:9px; margin-bottom:20px; }
  input, select { font-size:16px; padding-inline:9px; }
  button { padding-inline:12px; }
  li, #composer { gap:8px; }
}`
}

export function generateLocal(prompt: string, base: Artifact | null): Artifact {
  if (
    base?.html.includes('data-kind="split"') ||
    (!base && /(?:[aａ]{2}|分[帐账摊]|均摊|谁.*转给谁|垫付|平摊|split.?bill)/i.test(prompt))
  )
    return splitApp(prompt, base)
  const settings = options(prompt.trim(), base)
  const { kind, title, accent, dark, total, filter, notes, minutes } = settings
  const bits = [dark, total, filter, notes].map(Number).join('')
  const view =
    kind === 'ledger' ? ledger(settings) : kind === 'timer' ? timer(minutes) : checklist(settings)
  return {
    title,
    summary: view.summary,
    fields: view.fields,
    html: `<main data-local="${kind} ${accent} ${bits} ${minutes}">
  <header>
    <span class="logo">${icon(kind)}</span>
    <h1>${escapeText(title)}</h1>
    <span id="today"></span>
  </header>${view.html}
</main>`,
    css: styles(settings) + view.css,
    js: view.js,
  }
}
