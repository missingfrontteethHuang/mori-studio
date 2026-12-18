(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[762,834],{2326:()=>{},3238:(e,t,r)=>{"use strict";r.d(t,{D:()=>s});let n=`import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './App.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`,o={"package.json":`{
  "name": "mori-react",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "typecheck": "tsc -b",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@types/node": "^26.6.12",
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.1",
    "typescript": "~7.0.2",
    "vite": "^8.4.3"
  },
  "engines": {
    "node": "^20.19.0 || >=22.12.0"
  }
}
`,"vite.config.ts":`import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
})
`,"tsconfig.json":`{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
`,"tsconfig.app.json":`{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023", "DOM"],
    "module": "esnext",
    "types": ["vite/client"],
    "allowArbitraryExtensions": true,
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "strict": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting */
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
`,"tsconfig.node.json":`{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023"],
    "types": ["node"],
    "skipLibCheck": true,

    /* Bundler mode */
    "module": "nodenext",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
`,".gitignore":`# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

.env
.env.*
`};var i=r(5288);function s(e,t="local"){var r,l;let c,{title:p,js:d,css:u,fields:f}=e,m=p.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("%","&#37;");return{...(0,i.reactSources)(d,u),"src/main.tsx":n,"src/storage.ts":(r=f,l=t,c=r.map(({key:e,type:t,unit:r})=>({key:e,type:t,unit:r})),`// Changes to the field definition create a separate local data store.
const fields = ${JSON.stringify(c,null,2)} as const
type Types = { string: string; number: number; boolean: boolean }
export type Values = { [F in typeof fields[number] as F['key']]: Types[F['type']] }
export type Row = Values & { id: string }

const schema: readonly { key: string; type: keyof Types; unit: string }[] = fields
const key = ['mori:react', ${JSON.stringify(l)}, location.pathname, JSON.stringify(fields)].join(':')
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
`),...o,"index.html":`<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="referrer" content="no-referrer" />
    <title>${m}</title>
    <style>body{margin:0}*,*::before,*::after{box-sizing:border-box}</style>
  </head>
  <body>
    <div id="root" data-mori-react="1"></div>
    <script type="module" src="/src/main.tsx"><\/script>
  </body>
</html>
`,"README.md":a}}let a=`# Mori 导出的 React 工程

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
`},3252:(e,t,r)=>{"use strict";r.d(t,{downloadApp:()=>p});var n=r(7518);let o=`<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <link rel="icon" href="data:,">
  <title>本地应用</title>
  <style>
    body { margin:0; display:flex; flex-direction:column; height:100vh; height:100dvh; font:14px/1.6 system-ui,sans-serif }
    #notice { margin:0; padding:10px 16px; background:#fff0d7; color:#693c08; text-align:center }
    iframe { flex:1; width:100%; min-height:0; border:0 }
  </style>
</head>
<body>
  <p id="notice" role="status">正在打开应用… 如果无法加载，请先完整解压所有文件。</p>
  <script src="snapshot.js"><\/script>
  <script src="runtime.js"><\/script>
</body>
</html>
`,i=`// 只以文本读取应用源码。这里不会执行生成的代码。
import { readFileSync, writeFileSync } from 'node:fs'
import { Buffer } from 'node:buffer'

const read = name => readFileSync(new URL('./src/' + name, import.meta.url), 'utf8')
const { title, storageId, fields } = JSON.parse(read('app.json'))
const data = {
  title, storageId, fields,
  html: read('app.html'),
  css: read('app.css'),
  js: read('app.js')
}
const encoded = Buffer.from(JSON.stringify(data)).toString('base64')
writeFileSync(new URL('./snapshot.js', import.meta.url), 'const snapshot = "' + encoded + '"\\n')
console.log('离线快照已更新，请重新打开 index.html。')
`,s=`# 应用源码与离线运行包

## 打开应用

解压整个文件夹，使用新版 Chrome、Edge、Firefox 或 Safari 双击打开 index.html。
运行无需联网、安装依赖或配置密钥。请将 index.html、snapshot.js 和 runtime.js 放在同一目录。
若浏览器限制打开本地文件，可在解压目录执行 \`python3 -m http.server 8787 --bind 127.0.0.1\`，
然后访问 http://127.0.0.1:8787/ 。请在同一地址下使用，文件模式与 HTTP 模式分别存储记录。

首次启动时记录为空。每次导出都有独立的存储标识，工作台的记录、对话和历史版本均留在工作台。
新记录只保存在当前浏览器的 localStorage，总量限制为 256 KiB。
浏览器对本地文件的存储支持不同。若无法读取本地存储，页面会提示记录仅在当前页面临时保留。
若写入时遇到空间或权限问题，应用会提示保存失败，并保留上次成功保存的记录。
更换浏览器、移动目录、使用隐私模式或清理站点数据都可能导致记录不可用。请仅使用演示数据。

## 修改应用

用文本编辑器打开 src 目录。app.html 是页面片段，app.css 负责样式，app.js 负责交互。
app.json 保存标题、存储标识和记录字段。更改字段或标识后，会使用独立的记录空间。

浏览器直接打开本地文件时限制读取其他文件，因此 index.html 使用 snapshot.js 里的离线快照。
编辑 src 后，在本目录用 Node.js 运行 \`node refresh.mjs\` 更新快照，再刷新 index.html。
更新工具只使用 Node.js 内置模块。运行原版应用无需 Node.js。

## 数据接口

runtime.js 创建只允许执行脚本的沙箱，使用 MessageChannel 与应用通信。
应用代码只能通过下列接口读写自己的记录。宿主页生成字符串 id，并校验 app.json 声明的字段。

- \`api.records\` 返回当前记录数组。
- \`await api.add(values)\` 新增一条记录，需提供全部字段，省略 id。
- \`await api.update(id, patch)\` 更新指定记录的部分字段，保留其余字段。
- \`await api.remove(id)\` 删除指定记录。

三种写操作成功时均返回最新数组，并同步更新 api.records。失败时 Promise 会被拒绝。
使用 addEventListener 绑定事件，使用 textContent 显示用户输入。脚本和样式请放进对应文件。
请从 index.html 启动应用，避免直接在浏览器打开未检查的 HTML 片段。分享前请自行核对源码内容。
`;var a=r(9392),l=r(3238),c=r(1328);function p(e){let t=new Blob([new Uint8Array(function(e){var t;if((0,a.Y)(e)){let t=(0,l.D)(e,crypto.randomUUID());return(0,n.L)(Object.fromEntries(Object.entries(t).map(([e,t])=>[e,(0,n._u)(t)])))}let{title:r,html:p,css:d,js:u}=e,f={title:r,storageId:crypto.randomUUID(),fields:e.fields.map(({key:e,type:t,unit:r})=>({key:e,type:t,unit:r}))},m=btoa(String.fromCharCode(...(0,n._u)(JSON.stringify({...f,html:p,css:d,js:u}))));return(0,n.L)({"README.md":(0,n._u)(s),"index.html":(0,n._u)(o),"runtime.js":(0,n._u)((t=(0,c.wG)("NONCE_PLACEHOLDER"),String.raw`'use strict'

function notify(text) {
  const note = document.getElementById('notice')
  note.textContent = text
  note.hidden = !text
}

function dataStore({ storageId, fields }) {
  const key = 'mori:export:' + storageId + ':' + location.pathname + ':' + JSON.stringify(fields)
  let previous = null
  let memoryOnly = false
  try {
    previous = localStorage.getItem(key)
  } catch {
    memoryOnly = true
  }
  let records = previous === null ? [] : JSON.parse(previous)
  if (!Array.isArray(records)) throw new Error('无效的记录格式')

  function check(input, partial) {
    if (!input || Object.getPrototypeOf(input) !== Object.prototype) throw new Error('无效的记录')
    const entries = Object.entries(input)
    if (!entries.length || (!partial && entries.length !== fields.length)) throw new Error('记录字段不完整')
    for (const [name, value] of entries) {
      const field = fields.find(item => item.key === name)
      if (!field || field.type !== typeof value || !['number', 'string', 'boolean'].includes(typeof value)
          || ['id', '__proto__', 'constructor', 'prototype'].includes(name)) throw new Error('记录字段无效')
      if (typeof value === 'number' && (!Number.isFinite(value)
          || (field.unit === '分' && !Number.isSafeInteger(value)))) throw new Error('数字无效')
    }
    return input
  }

  function write({ op, id, values }) {
    let next
    if (op === 'add') {
      next = [...records, { ...check(values, false), id: crypto.randomUUID() }]
    } else {
      const index = records.findIndex(row => row.id === id)
      if (index < 0) throw new Error('找不到记录')
      next = records.slice()
      if (op === 'remove') next.splice(index, 1)
      else if (op === 'update') next[index] = { ...next[index], ...check(values, true) }
      else throw new Error('无效的操作')
    }
    const json = JSON.stringify(next)
    if (new TextEncoder().encode(json).length > 256 * 1024) throw new Error('记录总量超过 256 KiB')
    if (!memoryOnly) {
      if (localStorage.getItem(key) !== previous) throw new Error('记录已在其他页面更新，请刷新后重试')
      localStorage.setItem(key, json)
      previous = json
    }
    records = next
    return records
  }
  return { records, write, memoryOnly }
}

function launch({ title, storageId, fields, html, css, js }) {
  const store = dataStore({ storageId, fields })
  const frame = document.createElement('iframe')
  document.title = frame.title = title
  frame.sandbox.add('allow-scripts')
  frame.referrerPolicy = 'no-referrer'
  frame.inert = true
  const { port1: port, port2 } = new MessageChannel()
  const notice = store.memoryOnly ? '浏览器未开放本地存储，记录仅在当前页面临时保留。' : ''
  let ready = false
  const timer = setTimeout(() => fail('应用启动超时，请检查代码后重试。'), 5000)

  function fail(message) {
    clearTimeout(timer)
    port.close()
    frame.remove()
    notify(message)
  }

  port.onmessage = ({ data }) => {
    if (!data) return
    if (data.type === 'error') return fail('页面运行出错，请检查源码并刷新。')
    if (data.type === 'ready') {
      clearTimeout(timer)
      ready = true
      frame.inert = false
      notify(notice)
    }
    if (data.type !== 'write' || !Number.isSafeInteger(data.request)) return
    const request = data.request
    if (!ready) return port.postMessage({ request, error: '应用仍在启动。' })
    try {
      const records = store.write(data.change)
      port.postMessage({ request, records })
      notify(notice)
    } catch (error) {
      const message = error instanceof DOMException ? '浏览器无法保存记录，请检查剩余空间和权限。' : error.message
      notify(message)
      port.postMessage({ request, error: message })
    }
  }

  frame.onload = () => {
    frame.onload = () => fail('页面已离开应用，请刷新后重试。')
    frame.contentWindow.postMessage(null, '*', [port2])
    port.postMessage({ type: 'init', html, css, js, records: store.records })
  }
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))))
  frame.srcdoc = ${JSON.stringify(t)}.replaceAll('NONCE_PLACEHOLDER', nonce)
  document.body.append(frame)
}

try {
  const bytes = Uint8Array.from(atob(snapshot), char => char.charCodeAt(0))
  launch(JSON.parse(new TextDecoder().decode(bytes)))
} catch {
  notify('无法读取离线快照或本地记录，请检查文件是否完整。')
}
`)),"snapshot.js":(0,n._u)(`const snapshot = "${m}"
`),"refresh.mjs":(0,n._u)(i),"src/app.html":(0,n._u)(p),"src/app.css":(0,n._u)(d),"src/app.js":(0,n._u)(u),"src/app.json":(0,n._u)(JSON.stringify(f,null,2)+"\n")})}(e))],{type:"application/zip"}),r=document.createElement("a"),p=e.title.normalize("NFKC").replace(/[^\p{L}\p{N} _-]+/gu,"").trim().slice(0,48);r.download=`mori-${p||"app"}.zip`,r.href=URL.createObjectURL(t),document.body.append(r);try{r.click()}finally{r.remove(),setTimeout(()=>URL.revokeObjectURL(r.href),3e4)}}},3646:()=>{},5288:(e,t,r)=>{"use strict";r.r(t),r.d(t,{changedSources:()=>d,reactSources:()=>p});var n=r(7430),o=r(3306),i=r.n(o);let s="App.tsx",a=e=>e.split("\n").length;function l(e,t){let r=[e];for(;r.length;){let e=r.pop();for(let n of(("Identifier"===e.type||"JSXIdentifier"===e.type)&&t.add(e.name),Object.values(e)))if(Array.isArray(n))for(let e of n)e&&"string"==typeof e.type&&r.push(e);else n&&"string"==typeof n.type&&r.push(n)}}function c(e,t){let r=t.replace(/\.tsx?$/,"");if(!e.includes("/"))return"./"+r;let n=e.split("/")[0]+"/";return r.startsWith(n)?"./"+r.slice(n.length):"../"+r}function p(e,t){let r={"src/App.tsx":e,"src/App.css":t};try{Object.assign(r,function e(t){let{program:r}=(0,n.parse)(t,{sourceType:"module",plugins:["typescript","jsx"]}),o=[],i=new Map,p=new Map,d=r.body.find(e=>"ExportDefaultDeclaration"===e.type);if(!d||r.directives.length)return null;let u=function(e,t){let r=t.declaration;if("FunctionDeclaration"!==r.type||r.async||r.generator||r.params.length||r.typeParameters||r.body.directives.length||e.includes("useAppState")||185>a(e.slice(r.start,r.end)))return null;let n=r.body.body,o=n.at(-1);if(o?.type!=="ReturnStatement"||!o.argument)return null;let i=r.body.start+1,s=e.slice(i,o.start);if(24>a(s)||!/\buse[A-Z]\w*\(/.test(s))return null;let c=[];for(let e of n.slice(0,-1))if("FunctionDeclaration"===e.type&&e.id)c.push(e.id.name);else if("VariableDeclaration"===e.type&&"const"===e.kind)for(let{id:t}of e.declarations)if("Identifier"===t.type)c.push(t.name);else if("ArrayPattern"!==t.type)return null;else for(let e of t.elements){if(e&&"Identifier"!==e.type)return null;e&&c.push(e.name)}else if("ExpressionStatement"!==e.type)return null;let p=new Set;l(o,p);let d=c.filter(e=>p.has(e));if(!d.length||d.includes("__proto__"))return null;let u=d.length<6?"{ "+d.join(", ")+" }":"{\n    "+d.join(",\n    ")+",\n  }";return e.slice(0,t.start)+"function useAppState() {"+s+"return "+u+"\n}\n\n"+e.slice(t.start,i)+"\n  const "+u+" = useAppState()\n  "+e.slice(o.start)}(t,d);if(u)return e(u);let f="Identifier"===d.declaration.type?d.declaration.name:"App",m=0;for(let e of r.body){let r=t.slice(m,e.start).trim(),n=t.slice(e.start,e.end);if(m=e.end,"ImportDeclaration"===e.type){o.push(e);continue}if("EmptyStatement"===e.type)continue;let c=function(e){let t,r="ExportNamedDeclaration"===e.type?e.declaration:e;if(!r)return null;let n=!1,o="TSTypeAliasDeclaration"===r.type||"TSInterfaceDeclaration"===r.type;if("VariableDeclaration"===r.type){let[e]=r.declarations;if("const"!==r.kind||1!==r.declarations.length||"Identifier"!==e.id.type)return null;t=e.id.name,n=["ArrowFunctionExpression","FunctionExpression","CallExpression"].includes(e.init?.type??"")}else("FunctionDeclaration"===r.type||"ClassDeclaration"===r.type||o)&&(t=r.id?.name,n=!o);if(!t||!/^[A-Za-z_$][\w$]*$/.test(t))return null;let i=o?"lib/types.ts":n&&/^use[A-Z]/.test(t)?"hooks/"+t+".tsx":n&&/^[A-Z]/.test(t)&&!/^[A-Z_\d]+$/.test(t)?"components/"+t+".tsx":"lib/shared.tsx";return{name:t,type:o,file:i}}(e);if(!c&&e!==d)return null;let u=!c||c.name===f,y=u?s:c.file,h=a(n);if(y.startsWith("lib/")){let e=y,t=1;for(;(i.get(y)?.size??0)>0&&i.get(y).size+h>245;)y=e.replace(".","-"+ ++t+".")}if(c&&!u){if(p.has(c.name))return null;p.set(c.name,{file:y,type:c.type})}let g=i.get(y)??{parts:[],references:new Set,size:0},w=y!==s&&"ExportNamedDeclaration"!==e.type;g.parts.push((r?r+"\n":"")+(w?"export ":"")+n),g.size+=h+2+(r?a(r):0),l(e,g.references),i.set(y,g)}if(i.size<2)return null;t.slice(m).trim()&&i.get(s).parts.push(t.slice(m).trim());let y={};for(let[e,r]of i){let n=function(e,t,r,n,o){let i=[];for(let r of n){let n=r.source.value;if(!r.specifiers.length){e===s&&i.push(o.slice(r.start,r.end));continue}let a=[],l=[];for(let e of r.specifiers){if(!t.has(e.local.name))continue;let r=o.slice(e.start,e.end);"ImportSpecifier"===e.type?l.push(r):a.push(r)}if(l.length&&a.push("{ "+l.join(", ")+" }"),!a.length)continue;let p="./storage"===n?c(e,"storage"):n;i.push("import "+("type"===r.importKind?"type ":"")+a.join(", ")+" from '"+p+"'")}let a=new Map;for(let[n,o]of r){if(o.file===e||!t.has(n))continue;let r=a.get(o.file)??[];r.push((o.type?"type ":"")+n),a.set(o.file,r)}for(let[t,r]of a)i.push("import { "+r.join(", ")+" } from '"+c(e,t)+"'");return i}(e,r.references,p,o,t);y["src/"+e]=[n.join("\n"),...r.parts].filter(Boolean).join("\n\n")+"\n"}return y}(e))}catch{}try{Object.assign(r,function(e){let t={};if(275>=a(e))return t;let r=i()(e).nodes,n=0,o=[],s=0;for(let i of r){let r=i.source.end.offset;if(s>n&&a(e.slice(n,r))>240){let r="styles/"+(o.length?"layout-"+(o.length+1):"base")+".css";t["src/"+r]=e.slice(n,s).trim()+"\n",o.push("@import './"+r+"';"),n=s}s=r}return o.length&&(t["src/App.css"]=o.join("\n")+"\n\n"+e.slice(n).trimStart()),t}(t))}catch{}return r}function d(e,t){let r=e?p(e.js,e.css):{},n=p(t.js,t.css);return[...new Set([...Object.keys(r),...Object.keys(n)])].filter(e=>r[e]!==n[e])}},8182:()=>{},9461:()=>{}}]);