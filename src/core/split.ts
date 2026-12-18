import type { Artifact } from '@/core/contracts'

const palette: Record<string, string> = {
  绿: '#174f42',
  蓝: '#214c83',
  紫: '#654596',
  青: '#126271',
  橙: '#a5461e',
  红: '#8f3542',
  粉: '#a44565',
  黄: '#efc767',
  黑: '#262720',
  白: '#ffffff',
  棕: '#73442d',
  灰: '#465560',
}

function settings(prompt: string, base: Artifact | null) {
  const prior = base?.html.match(
    /^<main data-kind="split" data-theme="(#[0-9a-f]{6})" data-settle="([01])">/,
  )
  if (base && !prior) throw new Error('请打开本地生成的旅行 AA 账本，或新建一个项目。')
  const named =
    /(?:标题|(?:名称|名字)(?=\s*(?:修改|调整|更改|设置|改|换|设|为|叫|是|[:：]))|改名|取名|命名|叫做|名叫|叫)\s*(?:修改|调整|更改|设置|改|换|设)?(?:为|成|叫|是|作)?[\s:：]*(?:[「《“"'【]([^」》”"'】\n]+)[」》”"'】]|([^,，。！;；、\n]+))/.exec(
      prompt,
    )
  const title = (
    named?.[1] ||
    named?.[2]?.split(/(?:并且?|然后|再)(?:把|将|改|加|换|开|显|设|用)/)[0] ||
    base?.title ||
    '旅行 AA 账本'
  ).trim()
  if (!title || title.length > 30) throw new Error('请输入 1 至 30 个字的账本标题。')
  const text = named ? prompt.replace(title, '') : prompt
  const hex = text.match(/#([\da-f]{6}|[\da-f]{3})(?![\da-f])/i)?.[1]?.toLowerCase()
  const color =
    text.match(/([绿蓝紫青橙红粉黄黑白棕灰])(?:色|系|调)/)?.[1] ??
    text.match(
      /(?:主色|配色|颜色|主题|改成|换成|改为|用)[^，。\n]{0,5}?([绿蓝紫青橙红粉黄黑白棕灰])/,
    )?.[1]
  const accent = hex
    ? '#' + (hex.length === 3 ? hex.replace(/./g, '$&$&') : hex)
    : palette[color ?? ''] || prior?.[1] || palette.绿

  const feature =
    /结算|结清|转账|还款|还钱|谁(?:应该?|要|该|需要)?(?:付给?|给|转给?|还给?|欠)谁|收付建议|清账/.exec(
      text,
    )
  const settle = feature
    ? !/(?:隐藏|关闭|关掉|取消|去掉|移除|删除|不要|暂不|不需要|不显示|不用)[^，。\n]{0,10}$/.test(
        text.slice(0, feature.index),
      ) &&
      !/^(?:关系|建议|功能|面板|模块)?(?:先|暂时)?(?:隐藏|关掉|关闭|去掉)/.test(
        text.slice(feature.index + feature[0].length),
      )
    : prior?.[2] === '1'
  if (
    /自动转账|真实转账|直接转账|在线支付|收款码|不均分|按比例|指定分摊|多币种|汇率|同步到|多人协作|图表|饼图|导出|上传|扫码/.test(
      text,
    )
  ) {
    throw new Error('本地 AA 账本按全部成员平摊人民币支出，支持手动标记已结清。请简化需求后重试。')
  }
  if (base && title === base.title && accent === prior?.[1] && settle === (prior?.[2] === '1')) {
    throw new Error(
      '这条指令没有产生可用的改动。可试试“' +
        (settle ? '隐藏' : '显示') +
        '结算建议”，或修改账本标题和主题色。',
    )
  }
  return { title, accent, settle }
}

function escapeText(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const scenery = `<svg class="landscape" aria-hidden="true" viewBox="0 0 340 150" preserveAspectRatio="xMaxYMax meet">
      <circle cx="248" cy="58" r="30" fill="#ffab68"/>
      <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8">
        <path d="M164 39q5-1 9 4 1-5 7-7m7-11q4 0 7 4 1-5 6-5m-45 33q3-1 6 2 1-4 5-4"/>
      </g>
      <path d="M24 150 131 81l27 11 48-30 37 21 33-11 28-15 36 28v65Z" fill="currentColor" opacity=".15"/>
      <path d="M0 150 124 96l26 8 41-15 18 5 31-12 36 20 64-47v95Z" fill="currentColor" opacity=".24"/>
      <path d="M90 150q80-43 120-34t130-31v65Z" fill="#112d26" opacity=".55"/>
      <path d="M199 150c60-26 118-8 54-40 21 26-58 16-85 40" fill="#ffcf9e"/>
      <g fill="#102e27">
        <path d="M300 150v-14h-11l10-15h-6l9-15h-4l9-18 10 18h-5l9 15h-6l10 15h-13v14Z"/>
        <path d="M267 150v-12h-7l9-13h-5l9-18 9 18h-4l9 13h-9v12Z"/>
        <path d="M122 150v-8h-7l8-12h-4l7-14 8 14h-4l8 12h-8v8Z"/>
      </g>
    </svg>`

const trash = `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>`
const transferSection = `
  <section id="settlement">
    <div class="heading"><h2>结算建议</h2><small id="state" role="status"></small></div>
    <p id="settled"></p>
    <ul id="transfers"></ul>
    <p class="tip">仅记录线下结清情况，不会发起真实转账。</p>
  </section>
  <template id="transfer-row">
    <li class="line">
      <div class="route"><strong class="from"></strong><span>→</span><strong class="to"></strong></div>
      <strong class="value"></strong><button class="mark" type="button">标记结清</button>
    </li>
  </template>`

function markup({ title, accent, settle }: ReturnType<typeof settings>) {
  return `<main data-kind="split" data-theme="${accent}" data-settle="${Number(settle)}">
  <div class="hero">
    ${scenery}
    <h1><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15"/></svg>${escapeText(title)}</h1>
    <div class="kicker">本次旅行总支出</div>
    <strong id="total" aria-live="polite">¥0.00</strong>
    <span id="share">添加同行成员后自动平摊</span>
  </div>
  <p role="alert" id="error" hidden></p>${settle ? transferSection : ''}
  <section>
    <div class="heading"><h2>同行成员</h2><small id="people-count"></small></div>
    <div class="add-person">
      <input id="member" aria-label="成员姓名" placeholder="多人用顿号分开，如小林、小齐" maxlength="180">
      <button id="addMember" type="button"><span aria-hidden="true">＋</span>添加</button>
    </div>
    <ul id="people"></ul>
    <p class="tip" id="rule">全部成员平摊所有费用，增删成员后会重新计算。</p>
  </section>
  <section>
    <div class="heading"><h2>新增费用</h2><small>人民币</small></div>
    <div class="compose">
      <label>项目<input id="entry" maxlength="60" placeholder="例如，晚餐"></label>
      <label>金额（元）<input id="amount" inputmode="decimal" maxlength="11" placeholder="0.00"></label>
      <label>垫付人<select id="payer" aria-label="垫付人"></select></label>
      <button id="add" type="button">记一笔</button>
    </div>
  </section>
  <section class="journal">
    <div class="heading"><h2>账单明细</h2><small id="count"></small></div>
    <ul id="entries"></ul>
    <p id="empty">还没有费用，记下旅途中的第一笔开销吧。</p>
  </section>
  <template id="person-row">
    <li class="line">
      <span class="avatar" aria-hidden="true"></span>
      <div class="details"><strong class="name"></strong><small class="portion"></small></div>
      <strong class="balance"></strong>
      <button class="remove" type="button">${trash}</button>
    </li>
  </template>
  <template id="entry-row">
    <li class="line">
      <div class="details"><strong class="name"></strong><small class="by"></small></div>
      <strong class="value"></strong>
      <button class="remove" type="button">${trash}</button>
    </li>
  </template>
</main>`
}

function styles(accent: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(accent.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const text = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? '#12241e' : '#fffefa'
  return `:root {
  --theme:${accent}; --text:${text}; --muted:#687268; --line:#e4e5dc;
  --dark:color-mix(in srgb,var(--theme) 65%,#162820);
  --light:color-mix(in srgb,var(--theme) 9%,#fff);
}
* { box-sizing:border-box; }
[hidden] { display:none!important; }
body { container-type:inline-size; margin:0; background:#f7f6ee; color:#20312a; font:15px/1.5 system-ui,"PingFang SC",sans-serif; font-variant-numeric:tabular-nums; }
main { max-width:760px; margin:auto; padding:clamp(14px,4vw,32px); }
p,h1,h2,ul { margin:0; }
ul { list-style:none; padding:0; }
.icon { flex:none; width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.hero { position:relative; isolation:isolate; overflow:hidden; background:var(--theme); color:var(--text); border-radius:20px; padding:clamp(18px,4vw,26px); }
.landscape { position:absolute; right:0; bottom:0; width:57%; max-height:100%; z-index:-1; }
h1 { display:flex; align-items:center; gap:9px; font-size:18px; overflow-wrap:anywhere; }
h1 .icon { width:22px; height:22px; }
.kicker { font-size:13px; margin-top:18px; opacity:.86; }
#total { display:block; font-size:clamp(30px,7vw,46px); line-height:1.28; letter-spacing:-1px; overflow-wrap:anywhere; }
#share { font-size:13px; }
section { background:#fffefb; border:1px solid var(--line); border-radius:18px; padding:clamp(14px,3.5vw,22px); margin-top:14px; }
.heading, .line, .add-person, button, .route { display:flex; align-items:center; gap:10px; }
.heading { justify-content:space-between; margin-bottom:14px; }
h2 { font-size:16px; }
small,.tip { display:block; font-size:12px; color:var(--muted); }
.tip { margin-top:10px; }
input,select,button { min-height:43px; border-radius:10px; font-size:15px; font-family:inherit; color:inherit; }
input,select { width:100%; min-width:0; padding:8px 11px; border:1px solid #dcdfd5; background:#fcfcf7; }
button { flex:none; justify-content:center; background:var(--theme); color:var(--text); padding:0 16px; border:1px solid #0001; font-weight:600; cursor:pointer; gap:4px; }
button:hover { filter:brightness(.94); }
button:disabled { cursor:wait; opacity:.65; }
:focus-visible { outline:2px solid #ec8541; outline-offset:2px; }
.compose { display:grid; grid-template-columns:1.35fr 1fr 1fr auto; gap:10px; align-items:end; }
label { font-size:13px; min-width:0; }
label input,label select { display:block; margin-top:6px; }
#people:not(:empty) { margin-top:12px; }
.line { padding:9px 0; }
.line + .line { border-top:1px solid var(--line); }
.line:last-child { padding-bottom:0; }
.avatar { display:grid; place-items:center; width:33px; height:33px; flex:none; border-radius:50%; background:var(--light); color:var(--dark); font-weight:650; }
li:nth-child(3n+2) .avatar { background:#ffebd9; color:#964e15; }
li:nth-child(3n) .avatar { background:#ece9fb; color:#634b91; }
.details,.route { flex:1; min-width:0; overflow-wrap:anywhere; }
.name,.route strong { font-size:14px; font-weight:600; }
.balance,.value { max-width:40%; overflow-wrap:anywhere; color:var(--dark); font-size:14px; }
.owed { color:#ac460a; }
.remove,.mark { padding:0 10px; min-height:36px; font-size:13px; }
.remove { color:var(--muted); background:none; border:0; min-width:36px; margin-right:-8px; }
.remove:hover { color:#a83620; background:#fff3ed; }
#settlement { background:#fffaf1; border-color:#efdfc7; }
#state,.route span { color:#aa4617; }
#settled { font-size:14px; }
#empty { text-align:center; padding:20px 0; color:var(--muted); font-size:13px; }
#error { position:sticky; top:6px; z-index:1; background:#ffeeda; color:#87360f; margin:10px 0; padding:12px; border-radius:10px; font-size:14px; }
@container(max-width:590px) {
  .compose { grid-template-columns:1fr 1fr; }
  input,select { font-size:16px; }
  .landscape { width:53%; }
  .line,.route,.add-person { gap:7px; }
  #share { display:block; max-width:62%; }
  button { padding-inline:11px; }
}
@container(max-width:400px) {
  .route { flex-basis:100%; }
  #transfers .line { flex-wrap:wrap; justify-content:space-between; }
  .avatar { display:none; }
  .balance,.value { font-size:13px; }
  .remove { padding:0 6px; }
}`
}

// Plain JS also goes into the exported application's source tab. All amounts stay in integer cents.
const arithmetic = String.raw`function parseAmount(input) {
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(input)) return 0;
  const [yuan, cents = ""] = input.split(".");
  return Number(yuan) * 100 + Number(cents.padEnd(2, "0"));
}

function summarize(rows) {
  const people = rows.filter(row => row.type === "member");
  const entries = rows.filter(row => row.type !== "member");
  const expenses = entries.filter(row => row.type === "expense");
  const total = expenses.reduce((sum, row) => sum + row.amountCents, 0);
  const average = people.length ? Math.floor(total / people.length) : 0;
  const extra = people.length ? total % people.length : 0;
  // 把除不尽的余分按加入顺序分配，每人最多多分摊一分。
  const members = people.map((person, index) => {
    const share = average + (index < extra ? 1 : 0);
    return { id: person.id, name: person.name, share, paid: 0, balance: -share };
  });
  const group = new Map(members.map(member => [member.id, member]));
  for (const entry of entries) {
    const payer = group.get(entry.payer);
    payer.balance += entry.amountCents;
    if (entry.type === "expense") payer.paid += entry.amountCents;
    else group.get(entry.receiver).balance -= entry.amountCents;
  }
  return { total, average, extra, members, group, entries, expenses };
}`

const settlement = `function suggest(members) {
  const due = members.filter(m => m.balance < 0).map(m => ({...m})).sort((a, b) => a.balance - b.balance);
  const owed = members.filter(m => m.balance > 0).map(m => ({...m})).sort((a, b) => b.balance - a.balance);
  const moves = [];
  let i = 0, j = 0;
  while (i < due.length && j < owed.length) {
    const from = due[i], to = owed[j];
    const amountCents = Math.min(-from.balance, to.balance);
    moves.push({ from, to, amountCents });
    from.balance += amountCents;
    to.balance -= amountCents;
    if (!from.balance) i++;
    if (!to.balance) j++;
  }
  return moves;
}

function showTransfers(members, entries) {
  const moves = suggest(members);
  byId("state").textContent = moves.length ? moves.length + " 笔待结清" : "";
  byId("settled").hidden = !!moves.length;
  byId("settled").textContent = entries.length ? "已全部结清" : "记下共同费用后，这里会列出谁该转给谁。";
  const list = byId("transfers");
  list.replaceChildren();
  for (const { from, to, amountCents } of moves) {
    const row = clone("transfer-row");
    row.querySelector(".from").textContent = from.name;
    row.querySelector(".to").textContent = to.name;
    row.querySelector(".value").textContent = money(amountCents);
    const action = row.querySelector("button");
    action.setAttribute("aria-label", "标记结清 " + from.name + " 转给 " + to.name);
    action.addEventListener("click", () => save(() => api.add({
      type: "transfer", payer: from.id, receiver: to.id, name: "", amountCents
    })));
    list.append(row);
  }
}`

function script(settle: boolean) {
  return String.raw`${arithmetic}

${settle ? settlement : ''}

const byId = id => document.getElementById(id);
const clone = id => byId(id).content.firstElementChild.cloneNode(true);
const money = cents => "¥" + (cents / 100).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const member = byId("member"), payer = byId("payer");
const item = byId("entry"), amount = byId("amount");
let busy = false;

function warn(text) {
  byId("error").hidden = !text;
  byId("error").textContent = text;
  if (text) byId("error").scrollIntoView({ block: "nearest" });
}

async function save(write, after) {
  if (busy) return;
  warn("");
  busy = true;
  const controls = document.querySelectorAll("input, select, button");
  controls.forEach(control => control.disabled = true);
  try {
    await write();
    if (after) after();
  } catch {
    warn("未能完成保存，请检查记录后重试。");
  } finally {
    busy = false;
    controls.forEach(control => control.disabled = false);
    render(api.records);
  }
}

byId("addMember").addEventListener("click", () => {
  const names = member.value.trim().split(/[、,，;；\n]+/).map(name => name.trim()).filter(Boolean);
  if (!names.length || names.some(name => name.length > 20)) return warn("每个姓名请填写 1 至 20 个字。");
  const current = api.records.filter(row => row.type === "member").map(row => row.name);
  if (new Set([...current, ...names]).size !== current.length + names.length) return warn("已有同名成员，请用不同的昵称。");
  save(async () => {
    for (const name of names) {
      await api.add({ type: "member", name, amountCents: 0, payer: "", receiver: "" });
      member.value = names.slice(names.indexOf(name) + 1).join("、");
    }
  });
});

byId("add").addEventListener("click", () => {
  const name = item.value.trim();
  const amountCents = parseAmount(amount.value.trim());
  if (!payer.value) return warn("请先添加同行成员。");
  if (!name) return warn("请填写费用项目。");
  if (!amountCents) return warn("请输入大于 0 的金额，最多 8 位整数、2 位小数。");
  save(() => api.add({ type: "expense", name, amountCents, payer: payer.value, receiver: "" }), () => {
    item.value = "";
    amount.value = "";
  });
});

for (const input of [member, item, amount]) {
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.isComposing) byId(input === member ? "addMember" : "add").click();
  });
}

function render(rows) {
  const { total, average, extra, members, group, entries, expenses } = summarize(rows);
  byId("total").textContent = money(total);
  byId("people-count").textContent = members.length + " 人";
  byId("count").textContent = expenses.length + " 笔费用";
  byId("share").textContent = members.length
    ? members.length + " 人平摊 · 每人 " + money(average) + (extra ? " 至 " + money(average + 1) : "")
    : "添加同行成员后自动平摊";
  byId("rule").textContent = "全部成员平摊所有费用，增删成员后会重新计算。" +
    (extra ? "余下 " + extra + " 分按加入顺序分配，每人最多多付一分。" : "");
  ${settle ? 'showTransfers(members, entries);' : ''}
  const selected = payer.value;
  payer.replaceChildren();
  if (!members.length) payer.add(new Option("请先添加成员", ""));
  byId("people").replaceChildren();
  for (const person of members) {
    payer.add(new Option(person.name, person.id));
    const row = clone("person-row");
    row.querySelector(".avatar").textContent = Array.from(person.name)[0];
    row.querySelector(".name").textContent = person.name;
    row.querySelector(".portion").textContent = "垫付 " + money(person.paid) + " · 分摊 " + money(person.share);
    const status = row.querySelector(".balance");
    if (person.balance) {
      status.textContent = (person.balance > 0 ? "应收 " : "应付 ") + money(Math.abs(person.balance));
      status.classList.toggle("owed", person.balance < 0);
    } else status.textContent = entries.length ? "已结清" : "";
    const remove = row.querySelector("button");
    remove.setAttribute("aria-label", "删除成员 " + person.name);
    remove.addEventListener("click", () => {
      if (entries.some(entry => entry.payer === person.id || entry.receiver === person.id)) {
        return warn("这位成员还有垫付或结清记录，请先删除相关账单。");
      }
      save(() => api.remove(person.id));
    });
    byId("people").append(row);
  }
  if (group.has(selected)) payer.value = selected;

  byId("entries").replaceChildren();
  byId("empty").hidden = !!entries.length;
  for (const entry of entries.reverse()) {
    const row = clone("entry-row");
    const transfer = entry.type === "transfer";
    const from = group.get(entry.payer).name;
    const label = transfer ? from + " → " + group.get(entry.receiver).name : entry.name;
    row.querySelector(".name").textContent = label;
    row.querySelector(".by").textContent = transfer ? "已结清 · 不计入支出" : from + " 垫付";
    row.querySelector(".value").textContent = money(entry.amountCents);
    const remove = row.querySelector("button");
    if (transfer) remove.textContent = "撤销";
    remove.setAttribute("aria-label", (transfer ? "撤销结清 " : "删除费用 ") + label);
    remove.addEventListener("click", () => save(() => api.remove(entry.id)));
    byId("entries").append(row);
  }
}

render(api.records);`
}

export function splitApp(prompt: string, base: Artifact | null): Artifact {
  const options = settings(prompt.trim(), base)
  return {
    title: options.title,
    summary:
      '按全部成员平摊费用，列出各人垫付和应收应付金额。' +
      (options.settle ? '显示结算建议，可标记结清和撤销。' : ''),
    fields: [
      { key: 'type', type: 'string', unit: '' },
      { key: 'name', type: 'string', unit: '' },
      { key: 'amountCents', type: 'number', unit: '分' },
      { key: 'payer', type: 'string', unit: '' },
      { key: 'receiver', type: 'string', unit: '' },
    ],
    html: markup(options),
    css: styles(options.accent),
    js: script(options.settle),
  }
}
