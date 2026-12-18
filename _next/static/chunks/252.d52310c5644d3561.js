"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[252],{3252:(e,t,r)=>{r.d(t,{downloadApp:()=>l});var o=r(7518);let n=`<!doctype html>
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
`,s=`// 只以文本读取应用源码。这里不会执行生成的代码。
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
`,a=`# 应用源码与离线运行包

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
`;var i=r(9392),c=r(3238),d=r(1328);function l(e){let t=new Blob([new Uint8Array(function(e){var t;if((0,i.Y)(e)){let t=(0,c.D)(e,crypto.randomUUID());return(0,o.L)(Object.fromEntries(Object.entries(t).map(([e,t])=>[e,(0,o._u)(t)])))}let{title:r,html:l,css:p,js:m}=e,f={title:r,storageId:crypto.randomUUID(),fields:e.fields.map(({key:e,type:t,unit:r})=>({key:e,type:t,unit:r}))},u=btoa(String.fromCharCode(...(0,o._u)(JSON.stringify({...f,html:l,css:p,js:m}))));return(0,o.L)({"README.md":(0,o._u)(a),"index.html":(0,o._u)(n),"runtime.js":(0,o._u)((t=(0,d.wG)("NONCE_PLACEHOLDER"),String.raw`'use strict'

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
`)),"snapshot.js":(0,o._u)(`const snapshot = "${u}"
`),"refresh.mjs":(0,o._u)(s),"src/app.html":(0,o._u)(l),"src/app.css":(0,o._u)(p),"src/app.js":(0,o._u)(m),"src/app.json":(0,o._u)(JSON.stringify(f,null,2)+"\n")})}(e))],{type:"application/zip"}),r=document.createElement("a"),l=e.title.normalize("NFKC").replace(/[^\p{L}\p{N} _-]+/gu,"").trim().slice(0,48);r.download=`mori-${l||"app"}.zip`,r.href=URL.createObjectURL(t),document.body.append(r);try{r.click()}finally{r.remove(),setTimeout(()=>URL.revokeObjectURL(r.href),3e4)}}}}]);