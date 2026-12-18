import type { Artifact } from './contracts'
import { mainSource, viteTemplate } from './vite-template'
import { reactSources } from './react-modules'

// The project view is deterministic. A newly downloaded archive gets a private data namespace.
export function reactProject(artifact: Artifact, storageId = 'local'): Record<string, string> {
  const { title, js, css, fields } = artifact
  const escaped = title
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('%', '&#37;')
  return {
    ...reactSources(js, css),
    'src/main.tsx': mainSource,
    'src/storage.ts': storageSource(fields, storageId),
    ...viteTemplate,
    'index.html': `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="referrer" content="no-referrer" />
    <title>${escaped}</title>
    <style>body{margin:0}*,*::before,*::after{box-sizing:border-box}</style>
  </head>
  <body>
    <div id="root" data-mori-react="1"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    'README.md': projectGuide,
  }
}

const projectGuide = `# Mori 导出的 React 工程

本项目基于官方 create-vite 9.4.1 的 react-ts 模板。使用 Node.js 22.12+ 和 npm。
应用可独立运行，无需工作台或模型密钥。独立工程运行在自己的站点，运行前请检查生成的组件代码并使用虚构数据。

## 本地开发

在解压后的项目根目录执行以下命令，打开终端显示的本机地址。

\`\`\`sh
npm install
npm run dev
\`\`\`

- src/App.tsx 负责组装页面。按应用实际需要，组件、共享逻辑和自定义 Hook 分别放在 src/components、src/lib 和 src/hooks。src/main.tsx 负责挂载页面。
- 在 src/App.css 中调整样式。较长的样式表会按规则顺序引入 src/styles 中的文件。
- 运行 \`npm run typecheck\` 单独检查 TypeScript 类型。生成的代码可能需要补充或修正类型。
- 运行 \`npm run build\` 使用 Vite 打包，运行 \`npm run preview\` 预览生产构建。可将 dist/ 部署到静态站点。请通过 HTTP 或 HTTPS 访问。

## 本地数据

src/storage.ts 提供 api.records 及异步的 api.add、api.update、api.remove。每次写入返回新记录数组，供组件更新状态。
每个导出包拥有独立的本地数据空间，初始为空。工作台对话、记录及版本历史留在工作台。
记录保存在当前浏览器的 localStorage，限 256 KiB。域名、端口、路径或字段变化会切换数据空间。清理站点数据会移除记录。
`

function storageSource(fields: Artifact['fields'], storageId: string) {
  const schema = fields.map(({ key, type, unit }) => ({ key, type, unit }))
  return `// Changes to the field definition create a separate local data store.
const fields = ${JSON.stringify(schema, null, 2)} as const
type Types = { string: string; number: number; boolean: boolean }
export type Values = { [F in typeof fields[number] as F['key']]: Types[F['type']] }
export type Row = Values & { id: string }

const schema: readonly { key: string; type: keyof Types; unit: string }[] = fields
const key = ['mori:react', ${JSON.stringify(storageId)}, location.pathname, JSON.stringify(fields)].join(':')
const limit = 256 * 1024

function check(input: unknown, partial: boolean) {
  if (!input || Object.getPrototypeOf(input) !== Object.prototype) throw new Error('记录格式无效')
  const entries = Object.entries(input)
  if (!entries.length || (!partial && entries.length !== fields.length)) {
    throw new Error('记录字段不完整')
  }
  for (const [name, value] of entries) {
    const field = schema.find(item => item.key === name)
    if (!field || field.type !== typeof value || ['id', '__proto__', 'constructor', 'prototype'].includes(name)) {
      throw new Error('记录字段无效')
    }
    if (typeof value === 'number' && (!Number.isFinite(value) ||
        (field.unit === '分' && !Number.isSafeInteger(value)))) throw new Error('数值无效')
  }
}

function load(json: string | null): Row[] {
  if (json === null) return []
  const data: unknown = JSON.parse(json)
  if (!Array.isArray(data)) throw new Error('本地记录格式无效')
  const ids = new Set<string>()
  for (const row of data) {
    const { id, ...values } = row
    if (typeof id !== 'string' || !id || ids.has(id)) throw new Error('记录标识无效')
    ids.add(id)
    check(values, false)
  }
  return data
}

let previous = localStorage.getItem(key)
let rows = load(previous)

function save(next: Row[]): Row[] {
  const json = JSON.stringify(next)
  if (new TextEncoder().encode(json).length > limit) throw new Error('记录超过 256 KiB')
  if (localStorage.getItem(key) !== previous) throw new Error('记录已在其他页面更新，请刷新')
  localStorage.setItem(key, json)
  previous = json
  rows = next
  return structuredClone(rows)
}

function indexOf(id: string) {
  const index = rows.findIndex(row => row.id === id)
  if (index < 0) throw new Error('找不到记录')
  return index
}

export const api = {
  get records(): Row[] {
    return structuredClone(rows)
  },
  async add(values: Values): Promise<Row[]> {
    check(values, false)
    return save([...rows, { ...values, id: crypto.randomUUID() }])
  },
  async update(id: string, patch: Partial<Values>): Promise<Row[]> {
    check(patch, true)
    const next = rows.slice()
    const index = indexOf(id)
    next[index] = { ...next[index], ...patch }
    return save(next)
  },
  async remove(id: string): Promise<Row[]> {
    const index = indexOf(id)
    return save(rows.filter((_, i) => i !== index))
  },
}
`
}
