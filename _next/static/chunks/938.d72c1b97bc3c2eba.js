"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[938],{6938:(e,t,n)=>{n.d(t,{generateLocal:()=>y});let r={绿:"#174f42",蓝:"#214c83",紫:"#654596",青:"#126271",橙:"#a5461e",红:"#8f3542",粉:"#a44565",黄:"#efc767",黑:"#262720",白:"#ffffff",棕:"#73442d",灰:"#465560"},a=`<svg class="landscape" aria-hidden="true" viewBox="0 0 340 150" preserveAspectRatio="xMaxYMax meet">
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
    </svg>`,o='<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>',i=`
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
  </template>`,s=String.raw`function parseAmount(input) {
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
}`,l=`function suggest(members) {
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
}`,d={ledger:"随手记账本",travel:"旅行清单",todo:"待办清单",habit:"每日打卡",timer:"专注计时器"};function c(e){return/记[账帐]|[账帐]本|[账帐]单|支出|花销|开销|消费记录|expense/i.test(e)?"ledger":/番茄|计时|倒数|专注|pomodoro|timer/i.test(e)?"timer":/打卡|习惯|habit/i.test(e)?"habit":/旅行|出游|行李|出差|出行|打包清单|旅游|packing/i.test(e)?"travel":/待办|任务|清单|待做|to[- ]?do|checklist/i.test(e)?"todo":void 0}let p={蓝:"#3768e5",绿:"#13815d",青:"#047f88",紫:"#7c51d8",粉:"#e06198",红:"#d63a34",黄:"#f3c443",橙:"#ff702d",黑:"#242420",白:"#ffffff"},m={ledger:"M19 9V5a2 2 0 0 0-2-2L5 5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7m18 6h-5a2 2 0 0 0 0 4h5",travel:"M3 19 21 3l-6 18-4-7ZM11 14 21 3",todo:"M9 5h12M9 12h12M9 19h12M2 5l1 1 2-2M2 12l1 1 2-2M2 19l1 1 2-2",habit:"M12 21C6 21 3 17 3 11c6 0 9 3 9 10Zm0 0C12 11 14 5 21 3c0 8-2 12-8 13",timer:"M9 2h6M12 2v3m7 2 2-2M12 9v5l3 2M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0",add:"M12 5v14M5 12h14",remove:"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",check:"m5 12 5 5L20 7",reset:"M4 11a8 8 0 1 1 1 6M4 4v7h7"};function u(e){return`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${m[e]}"/></svg>`}let h=`const byId = id => document.getElementById(id);
function showDate() {
  byId("today").textContent = new Date().toLocaleDateString("zh-CN", {
    month: "long", day: "numeric", weekday: "short"
  });
}
showDate();`;function g(e){return`${h}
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
      ${e?'byId("filter").value = "";':""}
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
${e?'byId("filter").addEventListener("change", () => render(api.records));':""}`}function f(e,t,n,r,a,o,i){return`
  <div class="card">
    <div id="composer">${t}</div>
    <p id="error" role="alert"></p>
  </div>
  <section>
    <div class="section-head">
      <h2>${n}</h2>
      ${r}
    </div>
    <ul id="items"></ul>
    <div id="empty" data-label="${o}">
      <div class="stamp">${u(e)}</div>
      <strong id="empty-title">${o}</strong>
      <p id="tip">${i}</p>
    </div>
  </section>
  <template id="row">
    <li>
      ${a}
      <button class="remove" type="button" title="删除">${u("remove")}</button>
    </li>
  </template>`}function y(e,t){var n;if(t?.html.includes('data-kind="split"')||!t&&/(?:[aａ]{2}|分[帐账摊]|均摊|谁.*转给谁|垫付|平摊|split.?bill)/i.test(e)){let d;return{title:(d=function(e,t){let n=t?.html.match(/^<main data-kind="split" data-theme="(#[0-9a-f]{6})" data-settle="([01])">/);if(t&&!n)throw Error("请打开本地生成的旅行 AA 账本，或新建一个项目。");let a=/(?:标题|(?:名称|名字)(?=\s*(?:修改|调整|更改|设置|改|换|设|为|叫|是|[:：]))|改名|取名|命名|叫做|名叫|叫)\s*(?:修改|调整|更改|设置|改|换|设)?(?:为|成|叫|是|作)?[\s:：]*(?:[「《“"'【]([^」》”"'】\n]+)[」》”"'】]|([^,，。！;；、\n]+))/.exec(e),o=(a?.[1]||a?.[2]?.split(/(?:并且?|然后|再)(?:把|将|改|加|换|开|显|设|用)/)[0]||t?.title||"旅行 AA 账本").trim();if(!o||o.length>30)throw Error("请输入 1 至 30 个字的账本标题。");let i=a?e.replace(o,""):e,s=i.match(/#([\da-f]{6}|[\da-f]{3})(?![\da-f])/i)?.[1]?.toLowerCase(),l=i.match(/([绿蓝紫青橙红粉黄黑白棕灰])(?:色|系|调)/)?.[1]??i.match(/(?:主色|配色|颜色|主题|改成|换成|改为|用)[^，。\n]{0,5}?([绿蓝紫青橙红粉黄黑白棕灰])/)?.[1],d=s?"#"+(3===s.length?s.replace(/./g,"$&$&"):s):r[l??""]||n?.[1]||r.绿,c=/结算|结清|转账|还款|还钱|谁(?:应该?|要|该|需要)?(?:付给?|给|转给?|还给?|欠)谁|收付建议|清账/.exec(i),p=c?!/(?:隐藏|关闭|关掉|取消|去掉|移除|删除|不要|暂不|不需要|不显示|不用)[^，。\n]{0,10}$/.test(i.slice(0,c.index))&&!/^(?:关系|建议|功能|面板|模块)?(?:先|暂时)?(?:隐藏|关掉|关闭|去掉)/.test(i.slice(c.index+c[0].length)):n?.[2]==="1";if(/自动转账|真实转账|直接转账|在线支付|收款码|不均分|按比例|指定分摊|多币种|汇率|同步到|多人协作|图表|饼图|导出|上传|扫码/.test(i))throw Error("本地 AA 账本按全部成员平摊人民币支出，支持手动标记已结清。请简化需求后重试。");if(t&&o===t.title&&d===n?.[1]&&p===(n?.[2]==="1"))throw Error("这条指令没有产生可用的改动。可试试“"+(p?"隐藏":"显示")+"结算建议”，或修改账本标题和主题色。");return{title:o,accent:d,settle:p}}(e.trim(),t)).title,summary:"按全部成员平摊费用，列出各人垫付和应收应付金额。"+(d.settle?"显示结算建议，可标记结清和撤销。":""),fields:[{key:"type",type:"string",unit:""},{key:"name",type:"string",unit:""},{key:"amountCents",type:"number",unit:"分"},{key:"payer",type:"string",unit:""},{key:"receiver",type:"string",unit:""}],html:function({title:e,accent:t,settle:n}){return`<main data-kind="split" data-theme="${t}" data-settle="${Number(n)}">
  <div class="hero">
    ${a}
    <h1><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15"/></svg>${e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}</h1>
    <div class="kicker">本次旅行总支出</div>
    <strong id="total" aria-live="polite">\xa50.00</strong>
    <span id="share">添加同行成员后自动平摊</span>
  </div>
  <p role="alert" id="error" hidden></p>${n?i:""}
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
      <button class="remove" type="button">${o}</button>
    </li>
  </template>
  <template id="entry-row">
    <li class="line">
      <div class="details"><strong class="name"></strong><small class="by"></small></div>
      <strong class="value"></strong>
      <button class="remove" type="button">${o}</button>
    </li>
  </template>
</main>`}(d),css:function(e){let[t,n,r]=[1,3,5].map(t=>{let n=parseInt(e.slice(t,t+2),16)/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return`:root {
  --theme:${e}; --text:${.2126*t+.7152*n+.0722*r>.19?"#12241e":"#fffefa"}; --muted:#687268; --line:#e4e5dc;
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
}`}(d.accent),js:(n=d.settle,String.raw`${s}

${n?l:""}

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
  ${n?"showTransfers(members, entries);":""}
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

render(api.records);`)}}let m=function(e,t){let n=t&&function(e){let t=e.html.match(/^<main data-local="(ledger|travel|todo|habit|timer) (#[a-f0-9]{6}) ([01]{4}) (\d{1,3})">/);if(!t)throw Error("本地模式只能修改本地生成的版本。请切回原来的生成模式，或新建一个项目。");let[,n,r,a,o]=t;return{kind:n,title:e.title,accent:r,minutes:Number(o),dark:"1"===a[0],total:"1"===a[1],filter:"1"===a[2],notes:"1"===a[3]}}(t),r=function(e,t){let n=/(?:(?:标题|名字|名称|题目)\s*(?:请|帮我)?(?:设置|改|设|换|写|更改|调整|定|取)?(?:为|成|作|做|是|叫|用|[:：]|\s)|(?:取名|起名|命名|改名|叫做|名叫|叫)(?:为|成|作|做|是|叫)?)\s*/.exec(e),r=n?e.slice(n.index+n[0].length):e.replace(/^(?:请)?(?:做|生成|创建|写)(?:一)?个\s*/,""),a=r.match(/^[「《“"'【]([^」》”"'】\n]+)[」》”"'】]/),o=a?.[1]??(n&&r.split(/[,，。！；;、\n]|(?:并且?|然后|再)(?:把|将|加|改|换|设|增|用|开启|切换)/)[0]);if(!o||!n||a||t||c(e.slice(0,n.index))||(o=o.replace(/的(?:中文)?(?:记账本|账本|打卡工具|习惯打卡|待办清单|旅行清单|番茄钟|专注计时器|计时器|清单|小工具|应用)$/,"")),o&&o.trim().length>30)throw Error("请把标题缩短到 30 个字以内。");return o?.trim()}(e,!!t),a=r?e.replace(r,""):e,o=n?.kind??c(a)??c(e);if(!o||/联网|天气|地图|同步到|支付|转账|登[陆录]|注册|云端|导出|排行榜|图表|饼图|柱状图|折线图|二维码|调用接口|收入|收支|预算|搜索|查询|提醒|秒钟|休息|铃声/.test(a))throw Error("本地模式支持记账本、旅行清单、待办、习惯打卡和专注计时器。请简化需求，或切换生成模式。");let i=a.match(/(-?\d+(?:\.\d+)?)\s*(?:分钟|分(?:钟)?的|min)/i)?.[1];if("timer"===o&&i&&(!Number.isInteger(+i)||1>+i||+i>180))throw Error("请设置 1 到 180 分钟之间的整数时长。");function s(e,t=!1){let n=e.exec(a);return n?!/(?:删掉|删除|去掉|隐藏|取消|移除|关闭|不要|不需要|不用)[^，。\n]{0,6}$/.test(a.slice(0,n.index)):t}let l={kind:o,title:r||n?.title||d[o],accent:function(e){let t=e.match(/#([\da-f]{6}|[\da-f]{3})(?![\da-f])/i)?.[1];if(t)return"#"+(3===t.length?t.replace(/./g,"$&$&"):t).toLowerCase();let n=e.match(/([蓝绿青紫粉红黄橙黑白])(?:色|系|调)/)??e.match(/(?:主色|配色|颜色|主题|换成|改成|改为|用)[^，。\n]{0,5}?([蓝绿青紫粉红黄橙黑白])/);return n&&p[n[1]]}(a)||n?.accent||p.橙,dark:!/浅色|亮色|明亮|白天|日间|关闭深色|取消深色/.test(a)&&(/深色|暗色|暗黑|深黑|夜间|黑夜|dark/i.test(a)||!!n?.dark),minutes:"timer"===o&&i?+i:n?.minutes??25,total:"ledger"===o&&s(/合计|汇总|总计|总支出|总开销|总金额|累计|总额|总和|求和|统计|一共|加总|加起来/,n?.total),filter:"timer"!==o&&s(/筛选|过滤|只看|只显|未完成|未打卡|未勾选|全部和已完成/,n?.filter),notes:"ledger"===o&&s(/备注|附言/,n?.notes)};if(n&&Object.keys(l).every(e=>n[e]===l[e]))throw Error("这条指令没有产生可用的改动。可以试试"+("timer"===o?"调整分钟数":"ledger"===o?"增加总支出、备注或分类筛选":"增加未完成筛选")+"，也可以改标题、主色或切换深浅色。");return l}(e.trim(),t),{kind:y,title:x,accent:b,dark:v,total:w,filter:k,notes:C,minutes:$}=m,I=[v,w,k,C].map(Number).join(""),z="ledger"===y?function({total:e,notes:t,filter:n}){let r=["其他","餐饮","交通","购物","居家","娱乐","旅行"].map(e=>`<option>${e}</option>`).join(""),a=`
      <label class="name">项目<input id="entry" aria-label="项目" maxlength="60" placeholder="例如，咖啡"></label>
      <label>金额（元）<input id="amount" aria-label="金额" inputmode="decimal" maxlength="11" placeholder="0.00"></label>
      <label>分类<select id="category" aria-label="分类">${r}</select></label>
      ${t?'<label class="note">备注<input id="note" maxlength="80" placeholder="选填"></label>':""}
      <button id="add" type="button">${u("add")}记一笔</button>`,o=n?`<select id="filter" aria-label="分类筛选"><option value="">全部分类</option>${r}</select>`:"",i=`<span class="tag"></span>
      <div class="details"><strong class="label"></strong>${t?'<small class="memo"></small>':""}</div>
      <strong class="amount"></strong>`;return{fields:[{key:"name",type:"string",unit:""},{key:"amountCents",type:"number",unit:"分"},{key:"category",type:"string",unit:""},{key:"note",type:"string",unit:""}],summary:`按项目、金额和分类记账${t?"，可填写备注":""}，支持删除${e?"、实时汇总支出":""}${n?"、按分类筛选":""}。`,html:(e?`
  <div class="bill">
    <div><span>总支出</span><strong id="total" aria-live="polite"></strong></div>
    <div class="coin" aria-hidden="true">\xa5</div>
  </div>`:"")+f("ledger",a,'支出明细 <small id="count"></small>',o,i,"还没有支出记录","试着记下一杯咖啡的花费"),css:`
#composer { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,.8fr) auto; align-items:end; }
.note { grid-column:1/-1; grid-row:2; }
.tag { font-size:12px; border-radius:7px; padding:5px 8px; color:var(--ink); background:var(--tint); }
.memo { display:block; margin-top:4px; }
.amount { font-size:17px; letter-spacing:-.3px; overflow-wrap:anywhere; max-width:42%; }
${e?`.bill { display:flex; justify-content:space-between; align-items:center; padding:22px 26px; border-radius:18px; background:#252521; color:#fffaf2; margin-bottom:14px; }
.bill span { color:#d7d3cb; font-size:13px; }
#total { display:block; font-size:clamp(32px,7vw,46px); line-height:1.22; letter-spacing:-1.5px; overflow-wrap:anywhere; }
.coin { background:var(--accent); color:var(--button-text); flex:none; width:52px; height:52px; display:grid; place-items:center; border-radius:50%; font:700 29px Georgia,serif; transform:rotate(14deg); box-shadow:-5px 4px 0 color-mix(in srgb,var(--accent) 60%,#555); }`:""}
@container(max-width:600px) {
  #composer { grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
  .note { grid-row:auto; }
  .note + button { grid-column:1/-1; }
}
@container(max-width:370px) { .tag { padding:4px; } .amount { font-size:15px; } .coin { display:none; } }`,js:String.raw`${g(n)}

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
  const note = ${t?'byId("note").value.trim()':'""'};
  save(() => api.add({ name, amountCents, category, note }), true);
}

function render(records) {
  ${e?'byId("total").textContent = money(records.reduce((sum, entry) => sum + entry.amountCents, 0));':""}
  ${n?'const category = byId("filter").value;':""}
  const shown = records.filter(entry => ${n?"!category || entry.category === category":"true"}).reverse();
  byId("count").textContent = shown.length + " 笔";
  list.replaceChildren();
  for (const entry of shown) {
    const row = rowFor(entry);
    row.querySelector(".amount").textContent = money(entry.amountCents);
    row.querySelector(".tag").textContent = entry.category;
    ${t?'row.querySelector(".memo").textContent = entry.note;':""}
    list.append(row);
  }
  emptyState(records, shown.length);
}
render(api.records);`}}(m):"timer"===y?{fields:[],summary:`每轮专注 ${$} 分钟，可暂停、继续和重置。刷新页面后从头开始。`,html:`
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
      <button type="button" id="reset">${u("reset")}重置</button>
    </div>
  </section>`,css:`
.focus { display:grid; justify-items:center; padding:clamp(22px,6vw,40px) 12px; }
.dial { position:relative; display:grid; place-items:center; width:min(92%,300px,56vh); aspect-ratio:1; text-align:center; }
.dial svg { position:absolute; inset:0; width:100%; height:100%; transform:rotate(-90deg); stroke-width:4; stroke:var(--line); }
#arc { stroke:var(--accent); stroke-dasharray:100; }
.ticks { stroke-width:1.8; stroke-linecap:butt; stroke-dasharray:.55 4.372; stroke:var(--muted); opacity:.45; }
#clock { font-size:clamp(28px,min(12vw,10vh),58px); letter-spacing:-2px; }
#status { color:var(--muted); font-size:14px; margin:4px 0 0; }
.controls { display:flex; gap:12px; margin-top:26px; }
#start { min-width:115px; }
#reset { background:var(--line); color:var(--ink); }`,js:`${h}
const duration = ${$} * 60000;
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
render();`}:function({kind:e,filter:t}){let n="habit"===e,r="travel"===e,a=n?"习惯":r?"物品":"任务",o=`
      <input id="entry" aria-label="${a}名称" maxlength="80" placeholder="添加${a}，例如${n?"每天阅读 20 分钟":r?"护照、充电器":"整理桌面"}">
      <button id="add" type="button">${u("add")}添加</button>`,i=t?`<select id="filter" aria-label="筛选状态">
        <option value="">全部</option>
        <option value="pending">${n?"未打卡":"未完成"}</option>
        <option value="done">${n?"已打卡":"已完成"}</option>
      </select>`:"",s=`<label class="check">
        <input type="checkbox">
        <span>${u("check")}</span>
        <strong class="label"></strong>
      </label>
      ${n?'<small class="streak"></small>':""}`;return{fields:[{key:"name",type:"string",unit:""},...n?["lastDay","streak","priorDay","priorStreak"].map(e=>({key:e,type:"number",unit:"天"})):[{key:"done",type:"boolean",unit:""}]],summary:`可添加、删除${a}，${n?"按当天日期打卡并计算连续天数":"勾选完成后更新进度"}${t?"，支持按状态筛选":""}。`,html:`
  <div class="progress">
    <span>${n?"今日打卡":r?"已备齐":"已完成"}</span>
    <strong id="count" aria-live="polite"></strong>
    <div class="track"><div id="bar"></div></div>
  </div>`+f(e,o,n?"我的习惯":r?"随行物品":"任务列表",i,s,"还没有"+a,n?"从一个能坚持的小习惯开始":r?"先把最重要的证件加进来吧":"写下今天想完成的第一件事"),css:`
.progress { display:flex; gap:10px; align-items:center; font-size:13px; color:var(--muted); margin-bottom:20px; }
#count { color:var(--ink); }
.track { flex:1; height:7px; background:var(--line); border-radius:8px; overflow:hidden; }
#bar { height:100%; background:var(--accent); transition:width .2s ease; }
.check { position:relative; display:flex; align-items:center; flex:1; min-width:0; cursor:pointer; gap:12px; color:var(--ink); min-height:44px; }
.check input { position:absolute; width:22px; height:22px; margin:0; opacity:0; cursor:pointer; }
.check span { flex:none; display:grid; place-items:center; width:22px; height:22px; border:1.5px solid var(--muted); border-radius:${n?"50%":"7px"}; color:transparent; }
.check input:checked + span { color:var(--button-text); background:var(--accent); border-color:var(--accent); }
.check input:focus-visible + span { outline:2px solid var(--ink); outline-offset:3px; }
.check input:checked ~ strong { color:var(--muted); ${n?"":"text-decoration:line-through;"} }
.streak { flex:none; }`,js:`${g(t)}

${n?`// Compute calendar days in local time, including daylight-saving changes.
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
}, 30000);`:`function add(name) {
  save(() => api.add({ name, done: false }), true);
}

function change(entry, done) {
  save(() => api.update(entry.id, { done }));
}`}

function render(records) {
  ${n?"renderedDay = today();":""}
  const done = entry => ${n?"entry.lastDay === renderedDay":"entry.done"};
  const complete = records.filter(done).length;
  byId("count").textContent = complete + " / " + records.length;
  byId("bar").style.width = (complete * 100 / (records.length || 1)) + "%";
  ${t?'const state = byId("filter").value;':""}
  list.replaceChildren();
  for (const entry of records) {
    ${t?'if (state && done(entry) !== (state === "done")) continue;':""}
    const row = rowFor(entry);
    const check = row.querySelector("input");
    check.checked = done(entry);
    check.addEventListener("change", () => {
      const checked = check.checked;
      check.checked = done(entry);
      if (!busy) change(entry, checked);
    });
    ${n?`const count = entry.lastDay >= renderedDay - 1 ? entry.streak : 0;
    row.querySelector(".streak").textContent = count ? "连续 " + count + " 天" : "待打卡";`:""}
    list.append(row);
  }
  emptyState(records, list.childElementCount);
}
render(api.records);`}}(m);return{title:x,summary:z.summary,fields:z.fields,html:`<main data-local="${y} ${b} ${I} ${$}">
  <header>
    <span class="logo">${u(y)}</span>
    <h1>${x.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}</h1>
    <span id="today"></span>
  </header>${z.html}
</main>`,css:function({dark:e,accent:t}){return`:root {
  color-scheme:${e?"dark":"light"};
  ${e?`--paper:#1e1e1b; --card:#292924; --ink:#fff9ef;
  --muted:#c1bdb3; --line:#44443e; --danger:#ffa093;`:`--paper:#f8f6ef; --card:#fffefa; --ink:#24241f;
  --muted:#706e65; --line:#e5e2d9; --danger:#b32920;`}
  --accent:${t};
  --button-text:${function(e){let[t,n,r]=[1,3,5].map(t=>{let n=parseInt(e.slice(t,t+2),16)/255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4)});return .2126*t+.7152*n+.0722*r>.19?"#171714":"#fff"}(t)};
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
}`}(m)+z.css,js:z.js}}}}]);