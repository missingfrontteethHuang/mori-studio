import { validateArtifact, type Project } from './contracts'
import { reactRoot } from './react-format'

// The initial ledger belongs to this project, never to its source code or the exported app.
export function tripExample(): Project {
  const members = ['小林', '阿米', '小雨', '大熊'].map((name) => ({
    id: crypto.randomUUID(),
    kind: 'member',
    name,
    amount: 0,
    category: '',
    payer: '',
  }))
  const bills: [string, string, number, number][] = [
    ['洱海边的晚餐', '餐饮', 328, 0],
    ['古城民宿', '住宿', 1280, 0],
    ['昆明到大理', '交通', 640, 1],
    ['苍山索道', '门票', 440, 3],
    ['白族私房菜', '餐饮', 256, 2],
    ['手冲咖啡', '饮品', 96, 2],
    ['环海包车', '交通', 640, 1],
  ]
  const now = Date.now()
  const id = crypto.randomUUID()
  return {
    id: crypto.randomUUID(),
    active: id,
    updated: now,
    revised: 0,
    records: [
      ...members,
      ...bills.map(([name, category, yuan, who]) => ({
        id: crypto.randomUUID(),
        kind: 'expense',
        name,
        amount: yuan * 100,
        category,
        payer: members[who].id,
      })),
    ],
    versions: [
      {
        id,
        parent: null,
        created: now,
        mode: 'cloud',
        engine: 'React 模板',
        prompt: '做一个旅行分账工具，按类别看支出，记录谁付了钱，算出最后谁该转给谁。',
        artifact: validateArtifact({
          title: '旅伴分账',
          summary:
            '点击分类条筛选账单，打开结算建议查看应转金额。也可以从预览下方选择组件或直接修改标题。',
          fields: [
            { key: 'kind', type: 'string', unit: '' },
            { key: 'name', type: 'string', unit: '' },
            { key: 'amount', type: 'number', unit: '分' },
            { key: 'category', type: 'string', unit: '' },
            { key: 'payer', type: 'string', unit: '' },
          ],
          html: reactRoot,
          js,
          css,
        }),
      },
    ],
  }
}

const js = String.raw`import { useState, type FormEvent } from 'react'
import { api, type Row } from './storage'

const categories = ['餐饮', '交通', '饮品', '住宿', '门票', '其他']
const currency = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const money = (cents: number) => '¥' + currency.format(cents / 100)
const sum = (items: Row[]) => items.reduce((total, item) => total + item.amount, 0)

const icons = {
  plane: 'M22 2 15 22 10 14 2 9 22 2ZM10 14 22 2',
  disk: 'M2 14 5 5H19L22 14V19H2ZM2 14H22M6 16.5H8M11 16.5H12',
  plus: 'M12 4V20M4 12H20',
  person: 'M2 20V18Q2 14 9 14T16 18V20M13 7A4 4 0 1 1 5 7 4 4 0 1 1 13 7M19 6V12M16 9H22',
  notes: 'M5 3H19V21L16 19 12 21 8 19 5 21ZM9 8H15M9 12H15',
  swap: 'M3 7H21L17 3M21 17H3L7 21',
  close: 'M6 6 18 18M18 6 6 18',
  delete: 'M3 6H21M9 6V3H15V6M6 6 7 21H17L18 6M10 10V17M14 10V17',
}
function Icon({ name }: { name: keyof typeof icons }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={icons[name]} />
  </svg>
}

// Split in integer cents. Assign leftover cents in joining order.
function balances(people: Row[], expenses: Row[], total: number) {
  return people.map((p, index) => {
    const paid = sum(expenses.filter(e => e.payer === p.id))
    const share = Math.floor(total / people.length) + Number(index < total % people.length)
    return { ...p, paid, balance: paid - share }
  })
}

function transfers(members: ReturnType<typeof balances>) {
  const debtors = members.filter(m => m.balance < 0)
  const credits = members.filter(m => m.balance > 0).map(m => ({ ...m }))
  const plan = []
  for (const debtor of debtors) {
    let due = -debtor.balance
    for (const credit of credits) {
      const value = Math.min(due, credit.balance)
      if (value) plan.push({ from: debtor.name, to: credit.name, value })
      credit.balance -= value
      due -= value
      if (!due) break
    }
  }
  return plan
}

function Breakdown({ expenses, total, selected, select }: {
  expenses: Row[]; total: number; selected: string; select: (name: string) => void
}) {
  return <section>
    <div className="heading">
      <h3>消费统计</h3>
      <button onClick={() => select('')}>全部分类</button>
    </div>
    {categories.map(name => {
      const amount = sum(expenses.filter(e => e.category === name))
      const percent = (total ? 100 * amount / total : 0).toFixed(1) + '%'
      return <button key={name} className="category" aria-pressed={selected === name}
        onClick={() => select(selected === name ? '' : name)}>
        <b>{name}</b><span className="track"><i style={{ width: percent }} /></span>
        <span>{percent}</span><span>{money(amount)}</span>
      </button>
    })}
  </section>
}

function ExpenseList({ shown, people, filter, open }: {
  shown: Row[]; people: Row[]; filter: string; open: (id: string) => void
}) {
  return (
    <section className="details">
      <h3>消费明细</h3>
      {!shown.length && <p>{filter ? '暂无这类消费' : '还没有消费，点击「记一笔」开始记录。'}</p>}
      {shown.map(item => <div className="row" key={item.id}>
        <div><b>{item.name}</b>
          <small>{item.category} · {people.find(p => p.id === item.payer)?.name} 垫付</small>
        </div>
        <b>{money(item.amount)}</b>
        <button aria-label={'删除' + item.name} onClick={() => open(item.id)}><Icon name="delete" /></button>
      </div>)}
    </section>
  )
}

function MemberList({ members, open }: {
  members: ReturnType<typeof balances>; open: (id: string) => void
}) {
  return (
    <aside className="card">
      <div className="heading">
        <h3>同行成员</h3><span>{members.length}</span>
        <button onClick={() => open('添加成员')}><Icon name="person" /><span>添加成员</span></button>
      </div>
      {!members.length && <p>先添加同行成员，再记下第一笔费用。</p>}
      {members.map(m => <div key={m.id} className="row">
        <span className="avatar">{Array.from(m.name)[0]}</span>
        <div><b>{m.name}</b><small>已付 {money(m.paid)}</small></div>
        <b className={m.balance > 0 ? 'receive' : m.balance < 0 ? 'pay' : ''}>
          {m.balance === 0 ? '已平衡' : (m.balance > 0 ? '应收 ' : '应付 ') + money(Math.abs(m.balance))}
        </b>
      </div>)}
      <button className="settle" onClick={() => open('结算建议')}><Icon name="swap" /><span>查看结算建议</span></button>
    </aside>
  )
}

function Settlement({ plan }: { plan: ReturnType<typeof transfers> }) {
  return <>
    {!plan.length && <p>当前无需转账。</p>}
    {plan.map(t => <div className="row" key={JSON.stringify([t.from, t.to])}>
      <div>{t.from} → {t.to}</div><b>{money(t.value)}</b>
    </div>)}
    <p>费用由全员均摊，余下的分按加入顺序分配。</p>
  </>
}

export default function App() {
  const [rows, setRows] = useState<Row[]>(api.records)
  const [filter, setFilter] = useState('')
  const [dialog, setDialog] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const expenses = rows.filter(row => row.kind === 'expense').reverse()
  const people = rows.filter(row => row.kind === 'member')
  const total = sum(expenses)
  const members = balances(people, expenses, total)
  const plan = transfers(members)
  const shown = expenses.filter(e => !filter || e.category === filter)
  const memberForm = dialog === '添加成员'
  const bill = expenses.find(e => e.id === dialog)

  function open(name = '') {
    setError('')
    setDialog(name)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const text = (key: string) => String(data.get(key) || '').trim()
    const name = text('name')
    setSaving(true)
    try {
      if (bill) {
        setRows(await api.remove(bill.id))
      } else {
        if (!name) throw new Error('请输入名称')
        if (memberForm && people.some(p => p.name === name)) throw new Error('成员已存在')
        const amount = Math.round(Number(text('amount')) * 100)
        if (!memberForm && (!amount || amount < 0 || !people.some(p => p.id === text('payer')))) {
          throw new Error('请输入金额并选择付款人')
        }
        setRows(await api.add({ kind: memberForm ? 'member' : 'expense', name,
          amount, category: text('category'), payer: text('payer') }))
        if (!memberForm) setFilter('')
      }
      open()
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  return <>
    <header>
      <Icon name="plane" /><h1>旅伴分账</h1>
      <small><Icon name="disk" /><span>本地保存</span></small>
      <button className="primary" onClick={() => open(people.length ? '记一笔' : '添加成员')}>
        <Icon name="plus" /><span>记一笔</span>
      </button>
    </header>
    <main>
      <section className="overview card">
        <h2>大理漫游记</h2>
        <div className="totals">
          <div><small>总消费金额</small><strong>{money(total)}</strong></div>
          <div><small><Icon name="person" /><span>人均支出</span></small>
            <strong>{money(total / (people.length || 1))}</strong></div>
          <div><small><Icon name="notes" /><span>消费笔数</span></small><strong>{expenses.length} 笔</strong></div>
        </div>
      </section>
      <div className="ledger card">
        <Breakdown expenses={expenses} total={total} selected={filter} select={setFilter} />
        <div className="subtotal">
          <span>{filter || '全部'} · {shown.length} 笔</span><b>小计 {money(sum(shown))}</b>
        </div>
        <ExpenseList shown={shown} people={people} filter={filter} open={open} />
      </div>
      <MemberList members={members} open={open} />
    </main>
    {dialog && <div className="shade" onKeyDown={e => e.key === 'Escape' && !saving && open()}>
      <form className="card" role="dialog" aria-modal="true" aria-labelledby="caption" onSubmit={save}>
        <div className="heading"><h3 id="caption">{bill ? '删除费用' : dialog}</h3>
          <button type="button" aria-label="关闭" disabled={saving} onClick={() => open()}><Icon name="close" /></button>
        </div>
        {dialog === '结算建议' ? <>
          <Settlement plan={plan} />
        </> : <>
          {bill ? <p>确认删除「{bill.name}」{money(bill.amount)} 这笔消费吗？</p> : <>
            <label>{memberForm ? '成员姓名' : '消费项目'}
              <input name="name" autoFocus required maxLength={memberForm ? 12 : 30} />
            </label>
            {memberForm ? <p>新成员会参与全部费用的均摊。</p> : <>
              <label><span>金额（元）</span><input name="amount" type="number" min="0.01" max="9999999" step="0.01" required /></label>
              <label><span>分类</span><select name="category" defaultValue={filter || categories[0]}>
                {categories.map(name => <option key={name}>{name}</option>)}
              </select></label>
              <label><span>付款人</span><select name="payer">
                {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select></label>
            </>}
          </>}
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={saving}>{bill ? '确认删除' : '保存'}</button>
        </>}
      </form>
    </div>}
  </>
}
`

const css = `
:root {
  --accent: #5743ca;
  --tint: #f3f1ff;
  --line: #e6e8ef;
  color: #202234;
  background: #f7f8fb;
  font: 14px/1.5 system-ui, sans-serif;
  font-variant-numeric: tabular-nums;
}
h1, h2, h3 { margin: 0; font-weight: 700; line-height: 1.35 }
h1 { font-size: 21px; flex: 1 }
h2 { font-size: 19px; margin-bottom: 23px }
h3 { font-size: 18px }
button, input, select { font: inherit }
button, small, header, .heading, .subtotal, .row {
  display: flex;
  align-items: center;
  gap: 7px;
}
small, p, .heading > span { font-size: 13px; color: #6a7083 }
button {
  justify-content: center;
  font-weight: 600;
  color: var(--accent);
  border: none;
  border-radius: 8px;
  background: none;
  cursor: pointer;
  padding: 6px 0;
}
button:hover { background: var(--tint) }
button:focus-visible, input:focus, select:focus { outline: 2px solid #7e6bec; outline-offset: 2px }
button:disabled { opacity: .5; cursor: wait }
.primary { background: var(--accent); padding: 10px 20px; color: white }
.primary:hover { background: #4635b7 }

header {
  height: 68px;
  padding: 0 max(4%, (100% - 1140px) / 2);
  background: #fff;
  border-bottom: 1px solid var(--line);
}
header > svg { width: 29px; height: 29px; color: #6756eb; fill: #c4bcff }
header small { margin-right: 15px }
main {
  width: min(92%, 1140px);
  margin: 25px auto 100px;
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(260px, 1fr);
  gap: 20px;
  align-items: start;
}
.card {
  padding: clamp(16px, 2.7vw, 32px);
  background: white;
  border: 1px solid var(--line);
  border-radius: 16px;
}
.overview { grid-column: 1 / -1 }
.totals { display: grid; grid-template-columns: 2fr 1fr .86fr; align-items: center }
.totals > div + div { border-left: 1px solid var(--line); padding-left: clamp(15px, 3vw, 42px) }
strong { display: block; font-size: clamp(18px, 2.4vw, 27px); margin-top: 6px; overflow-wrap: anywhere }
.totals > div:first-child strong { font-size: clamp(32px, 5vw, 54px); line-height: 1.15; letter-spacing: -.03em }

.heading { margin-bottom: 12px }
.heading button { margin-left: auto; padding: 6px 3px }
.category {
  display: grid;
  width: 100%;
  grid-template-columns: auto 1fr 55px minmax(84px, auto);
  gap: 9px;
  color: inherit;
  padding: 9px;
  text-align: right;
  font-weight: 500;
}
.track { background: #f0f2f7; height: 8px; border-radius: 6px }
.track i { display: block; background: #a297eb; height: 100%; border-radius: inherit }
.category[aria-pressed=true], .subtotal, .settle { background: var(--tint); color: var(--accent); font-weight: 700 }
.category[aria-pressed=true] i { background: var(--accent) }
.subtotal { margin: 16px 0 20px; border-radius: 8px; justify-content: space-between; padding: 10px }
.details { border-top: 1px solid var(--line); padding-top: 20px }
.row { padding: 15px 0; gap: 11px }
.row + .row { border-top: 1px solid var(--line) }
.row div { flex: 1; overflow-wrap: anywhere; min-width: 0 }
.row small { display: block; margin-top: 2px }
.row button { padding: 8px; color: #80859b }
.row button:hover, [role=alert] { color: #bc3131 }
.avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--tint);
  color: #5145a1;
  font-weight: 700;
  display: grid;
  place-items: center;
}
.receive { color: #087859 }
.pay { color: #c84c0c }
.settle { width: 100%; padding: 12px; margin-top: 8px }
.settle:hover { background: #e7e4ff }

.shade { position: fixed; inset: 0; background: #16152b59; display: grid; place-items: center; padding: 16px }
form { width: min(100%, 370px); max-height: 95dvh; overflow: auto }
label { display: block; margin: 15px 0 0 }
input, select {
  display: block;
  width: 100%;
  height: 39px;
  color: inherit;
  background: white;
  padding: 5px 10px;
  margin-top: 6px;
  border-radius: 7px;
  border: 1px solid #d7d8e3;
}
form .primary { margin-top: 18px; width: 100% }
@media (max-width: 730px) {
  main { grid-template-columns: minmax(0, 1fr); margin-top: 14px; gap: 14px }
  aside { grid-row: 2 }
  .totals { grid-template-columns: 1fr 1fr; gap: 15px 0 }
  .totals > div:first-child { grid-column: 1 / -1 }
  .totals > div:nth-child(2) { padding-left: 0; border: 0 }
  .totals > div:first-child strong { font-size: 37px }
  h2 { margin-bottom: 12px }
  header { height: 60px }
  header small { display: none }
  .category { grid-template-columns: auto 1fr 48px minmax(77px, auto); padding: 9px 4px; font-size: 13px }
  .row { padding: 11px 0 }
}
`
