(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[485,834],{2326:()=>{},3207:(e,t,n)=>{"use strict";n.r(t),n.d(t,{default:()=>c});var r=n(7979),s=n(7675),i=n(4683),o=n(9392),l=n(3238),a=n(2819);function c({project:e,version:t}){let[n,p]=(0,s.useState)(t.parent??e.versions.find(e=>e.id!==t.id)?.id),d=e.versions.find(e=>e.id===n),u=(0,s.useMemo)(()=>{let e=({artifact:e})=>(0,o.Y)(e)?(0,l.D)(e):{"app.html":e.html,"app.css":e.css,"app.js":e.js,字段定义:JSON.stringify(e.fields,null,2)},n=e(d),r=e(t);return[...new Set([...Object.keys(n),...Object.keys(r)])].flatMap(e=>{let t=n[e]??"",s=r[e]??"";if(t===s)return[];let o=(0,i.YB)(e,e,t,s,void 0,void 0,{context:2,maxEditLength:2e3});return[{name:e,hunks:o?.hunks}]})},[d,t]);return(0,r.jsxs)("div",{className:"changes",children:[(0,r.jsxs)("div",{className:"changes-head",children:[(0,r.jsxs)("label",{children:["对比基准"," ",(0,r.jsx)("select",{"aria-label":"对比基准",value:n,onChange:e=>p(e.target.value),children:e.versions.map((e,n)=>e.id!==t.id&&(0,r.jsxs)("option",{value:e.id,children:["V",n+1," \xb7 ",e.artifact.title]},e.id))})]}),(0,r.jsxs)("b",{children:["→ V",e.versions.indexOf(t)+1]})]}),!u.length&&(0,r.jsx)("p",{className:"empty",children:"代码和字段没有变化"}),u.map(({name:e,hunks:t})=>(0,r.jsxs)("section",{children:[(0,r.jsxs)("h3",{children:[(0,r.jsx)(a.A,{size:16}),e]}),t?t.map((e,t)=>(0,r.jsxs)("pre",{children:[(0,r.jsxs)("span",{className:"lines",children:["@@ −",e.oldStart,",",e.oldLines," +",e.newStart,",",e.newLines," @@"]}),e.lines.map((e,t)=>(0,r.jsx)("span",{className:e.startsWith("+")?"ins":e.startsWith("-")?"del":"",children:e},t))]},t)):(0,r.jsx)("p",{children:"改动行数过多，请切到代码查看完整版。"})]},e))]})}},3238:(e,t,n)=>{"use strict";n.d(t,{D:()=>o});let r=`import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './App.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`,s={"package.json":`{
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
`};var i=n(5288);function o(e,t="local"){var n,a;let c,{title:p,js:d,css:u,fields:f}=e,m=p.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("%","&#37;");return{...(0,i.reactSources)(d,u),"src/main.tsx":r,"src/storage.ts":(n=f,a=t,c=n.map(({key:e,type:t,unit:n})=>({key:e,type:t,unit:n})),`// Changes to the field definition create a separate local data store.
const fields = ${JSON.stringify(c,null,2)} as const
type Types = { string: string; number: number; boolean: boolean }
export type Values = { [F in typeof fields[number] as F['key']]: Types[F['type']] }
export type Row = Values & { id: string }

const schema: readonly { key: string; type: keyof Types; unit: string }[] = fields
const key = ['mori:react', ${JSON.stringify(a)}, location.pathname, JSON.stringify(fields)].join(':')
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
`),...s,"index.html":`<!doctype html>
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
`,"README.md":l}}let l=`# Mori 导出的 React 工程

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
`},3646:()=>{},5288:(e,t,n)=>{"use strict";n.r(t),n.d(t,{changedSources:()=>d,reactSources:()=>p});var r=n(7430),s=n(3306),i=n.n(s);let o="App.tsx",l=e=>e.split("\n").length;function a(e,t){let n=[e];for(;n.length;){let e=n.pop();for(let r of(("Identifier"===e.type||"JSXIdentifier"===e.type)&&t.add(e.name),Object.values(e)))if(Array.isArray(r))for(let e of r)e&&"string"==typeof e.type&&n.push(e);else r&&"string"==typeof r.type&&n.push(r)}}function c(e,t){let n=t.replace(/\.tsx?$/,"");if(!e.includes("/"))return"./"+n;let r=e.split("/")[0]+"/";return n.startsWith(r)?"./"+n.slice(r.length):"../"+n}function p(e,t){let n={"src/App.tsx":e,"src/App.css":t};try{Object.assign(n,function e(t){let{program:n}=(0,r.parse)(t,{sourceType:"module",plugins:["typescript","jsx"]}),s=[],i=new Map,p=new Map,d=n.body.find(e=>"ExportDefaultDeclaration"===e.type);if(!d||n.directives.length)return null;let u=function(e,t){let n=t.declaration;if("FunctionDeclaration"!==n.type||n.async||n.generator||n.params.length||n.typeParameters||n.body.directives.length||e.includes("useAppState")||185>l(e.slice(n.start,n.end)))return null;let r=n.body.body,s=r.at(-1);if(s?.type!=="ReturnStatement"||!s.argument)return null;let i=n.body.start+1,o=e.slice(i,s.start);if(24>l(o)||!/\buse[A-Z]\w*\(/.test(o))return null;let c=[];for(let e of r.slice(0,-1))if("FunctionDeclaration"===e.type&&e.id)c.push(e.id.name);else if("VariableDeclaration"===e.type&&"const"===e.kind)for(let{id:t}of e.declarations)if("Identifier"===t.type)c.push(t.name);else if("ArrayPattern"!==t.type)return null;else for(let e of t.elements){if(e&&"Identifier"!==e.type)return null;e&&c.push(e.name)}else if("ExpressionStatement"!==e.type)return null;let p=new Set;a(s,p);let d=c.filter(e=>p.has(e));if(!d.length||d.includes("__proto__"))return null;let u=d.length<6?"{ "+d.join(", ")+" }":"{\n    "+d.join(",\n    ")+",\n  }";return e.slice(0,t.start)+"function useAppState() {"+o+"return "+u+"\n}\n\n"+e.slice(t.start,i)+"\n  const "+u+" = useAppState()\n  "+e.slice(s.start)}(t,d);if(u)return e(u);let f="Identifier"===d.declaration.type?d.declaration.name:"App",m=0;for(let e of n.body){let n=t.slice(m,e.start).trim(),r=t.slice(e.start,e.end);if(m=e.end,"ImportDeclaration"===e.type){s.push(e);continue}if("EmptyStatement"===e.type)continue;let c=function(e){let t,n="ExportNamedDeclaration"===e.type?e.declaration:e;if(!n)return null;let r=!1,s="TSTypeAliasDeclaration"===n.type||"TSInterfaceDeclaration"===n.type;if("VariableDeclaration"===n.type){let[e]=n.declarations;if("const"!==n.kind||1!==n.declarations.length||"Identifier"!==e.id.type)return null;t=e.id.name,r=["ArrowFunctionExpression","FunctionExpression","CallExpression"].includes(e.init?.type??"")}else("FunctionDeclaration"===n.type||"ClassDeclaration"===n.type||s)&&(t=n.id?.name,r=!s);if(!t||!/^[A-Za-z_$][\w$]*$/.test(t))return null;let i=s?"lib/types.ts":r&&/^use[A-Z]/.test(t)?"hooks/"+t+".tsx":r&&/^[A-Z]/.test(t)&&!/^[A-Z_\d]+$/.test(t)?"components/"+t+".tsx":"lib/shared.tsx";return{name:t,type:s,file:i}}(e);if(!c&&e!==d)return null;let u=!c||c.name===f,h=u?o:c.file,y=l(r);if(h.startsWith("lib/")){let e=h,t=1;for(;(i.get(h)?.size??0)>0&&i.get(h).size+y>245;)h=e.replace(".","-"+ ++t+".")}if(c&&!u){if(p.has(c.name))return null;p.set(c.name,{file:h,type:c.type})}let g=i.get(h)??{parts:[],references:new Set,size:0},x=h!==o&&"ExportNamedDeclaration"!==e.type;g.parts.push((n?n+"\n":"")+(x?"export ":"")+r),g.size+=y+2+(n?l(n):0),a(e,g.references),i.set(h,g)}if(i.size<2)return null;t.slice(m).trim()&&i.get(o).parts.push(t.slice(m).trim());let h={};for(let[e,n]of i){let r=function(e,t,n,r,s){let i=[];for(let n of r){let r=n.source.value;if(!n.specifiers.length){e===o&&i.push(s.slice(n.start,n.end));continue}let l=[],a=[];for(let e of n.specifiers){if(!t.has(e.local.name))continue;let n=s.slice(e.start,e.end);"ImportSpecifier"===e.type?a.push(n):l.push(n)}if(a.length&&l.push("{ "+a.join(", ")+" }"),!l.length)continue;let p="./storage"===r?c(e,"storage"):r;i.push("import "+("type"===n.importKind?"type ":"")+l.join(", ")+" from '"+p+"'")}let l=new Map;for(let[r,s]of n){if(s.file===e||!t.has(r))continue;let n=l.get(s.file)??[];n.push((s.type?"type ":"")+r),l.set(s.file,n)}for(let[t,n]of l)i.push("import { "+n.join(", ")+" } from '"+c(e,t)+"'");return i}(e,n.references,p,s,t);h["src/"+e]=[r.join("\n"),...n.parts].filter(Boolean).join("\n\n")+"\n"}return h}(e))}catch{}try{Object.assign(n,function(e){let t={};if(275>=l(e))return t;let n=i()(e).nodes,r=0,s=[],o=0;for(let i of n){let n=i.source.end.offset;if(o>r&&l(e.slice(r,n))>240){let n="styles/"+(s.length?"layout-"+(s.length+1):"base")+".css";t["src/"+n]=e.slice(r,o).trim()+"\n",s.push("@import './"+n+"';"),r=o}o=n}return s.length&&(t["src/App.css"]=s.join("\n")+"\n\n"+e.slice(r).trimStart()),t}(t))}catch{}return n}function d(e,t){let n=e?p(e.js,e.css):{},r=p(t.js,t.css);return[...new Set([...Object.keys(n),...Object.keys(r)])].filter(e=>n[e]!==r[e])}},8182:()=>{},9461:()=>{}}]);