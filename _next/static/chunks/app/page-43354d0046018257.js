(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[974],{1156:(e,t,r)=>{Promise.resolve().then(r.bind(r,8994))},1328:(e,t,r)=>{"use strict";let n;r.d(t,{ES:()=>h,_i:()=>y,wG:()=>b});var s=r(8175),i=r(9392),a=r(3124),o=r(9892);let l=a.Ikc({source:a.KCZ([a.aig().int().nonnegative(),a.YjP().regex(/^\d{1,6}:\d{1,6}$/)]),before:a.YjP().min(1).max(32768),value:a.YjP().min(1).max(1e3),target:a.L5J()}),c="这段文字与源码不一致，请重新选择静态文字。",d=new Set(["react","./storage","./App.css"]);class u extends Error{}function p(e){return"object"==typeof e&&null!==e&&Object.getPrototypeOf(e)===Object.prototype}function m(e,t,r){if(!p(t))throw Error("记录格式无效。");let n=Object.entries(t);if(!n.length||!r&&n.length!==e.length)throw Error("记录的字段不完整。");let s={};for(let[t,r]of n){let n=e.find(e=>e.key===t);if(!n||n.type!==typeof r||"id"===t||"__proto__"===t)throw Error("记录与当前版本的数据格式不一致。");if("number"==typeof r){if(!Number.isFinite(r))throw Error("请输入有限的数字。");if("分"===n.unit&&!Number.isSafeInteger(r))throw Error("以分计的金额必须是安全整数。")}s[t]=r}return s}let f={syntax:"预览脚本存在语法错误。",runtime:"预览运行出错，请重试或恢复其他版本。",empty:"预览没有可显示的内容。",timeout:"预览启动超时，请重试。"};class h extends Error{kind;line;constructor(e,t=null){super(f[e]),this.kind=e,this.line=t,this.name="SandboxError"}}let x=a.YjP().regex(/^(?:#[\da-f]{6}|transparent)$/i),g=a.Ikc({color:x,background:x,size:a.aig().int().min(1).max(2048),radius:a.aig().int().min(0).max(1e6),bold:a.zMY(),bottomHalf:a.zMY().optional()});function b(e=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))))){return String.raw`<!doctype html><html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'nonce-${e}'; style-src 'unsafe-inline'; img-src data:">
<meta name="referrer" content="no-referrer">
<style>body{margin:0}*,*::before,*::after{box-sizing:border-box}</style>
<body>
<script nonce="${e}">
(() => {
  const nonce = document.currentScript.nonce
  document.currentScript.remove()
  const blocked = /^(script|style|iframe|frame|frameset|object|embed|base|meta|link|foreignobject|animate|animatetransform|set)$/i
  function clean(fragment) {
    for (const el of fragment.querySelectorAll("*")) {
      if (blocked.test(el.localName)) { el.remove(); continue }
      if (el instanceof HTMLTemplateElement) clean(el.content)
      for (const attr of [...el.attributes]) {
        const name = attr.localName.toLowerCase()
        const localImage = /^(img|image)$/i.test(el.localName) && /^data:image\//i.test(attr.value)
        const localRef = attr.value.startsWith("#") && !/^(a|area)$/i.test(el.localName)
        if (/^on|^(action|formaction|target|formtarget|ping|download|srcdoc|srcset|poster|nonce|autofocus)$/.test(name)
          || (name === "href" && !localRef && !localImage) || (name === "src" && !localImage)) {
          el.removeAttributeNode(attr)
        }
      }
    }
  }
  addEventListener("submit", event => event.preventDefault(), true)
  addEventListener("click", event => {
    if (event.target.closest?.("a,area")) event.preventDefault()
    // Without allow-forms Chromium blocks native submission before dispatching
    // submit. Reproduce validation and the local event, never the navigation.
    const button = event.target.closest?.("button,input")
    if (!button?.form || button.type !== "submit" || button.disabled || event.defaultPrevented) return
    const form = button.form
    event.preventDefault()
    if (button.formNoValidate || form.noValidate || form.reportValidity()) {
      form.dispatchEvent(new SubmitEvent("submit", { bubbles:true, cancelable:true, submitter:button }))
    }
  })

  addEventListener("message", event => {
    if (event.source !== parent || !event.ports[0]) return
    const port = event.ports[0]
    const pending = new Map()
    let sequence = 0
    let rows
    const write = change => new Promise((resolve, reject) => {
      const request = ++sequence
      port.postMessage({type:"write", request, change})
      pending.set(request, {resolve, reject})
    })
    const api = Object.freeze({
      get records() { return rows },
      add: values => write({op:"add", values}),
      update: (id, values) => write({op:"update", id, values}),
      remove: id => write({op:"remove", id})
    })
    Object.defineProperty(window, "api", {value:api})
    const staticIds = new WeakMap()
    const staticText = new WeakMap()
    const highlight = document.createElement("style")
    const style = document.createElement("style")
    let originalCss, react
    let inspecting = false
    let editor
    function targetAt(element) {
      if (!(element instanceof Element)) return null
      if (inspecting === "component") element = element.closest("button,[role=button]") || element
      const svg = element.closest("svg")
      if (svg) element = svg.closest("button, a, label, [role=button]") || svg.parentElement
      if (!element || element === document.body || !document.body.contains(element)) return null
      const path = []
      for (let el = element; el; el = el.parentElement) {
        if (el === document.body) { path.unshift("body"); break }
        const id = staticIds.get(el)
        if (id && el.id === id && document.querySelectorAll("#" + id).length === 1) {
          path.unshift("#" + id)
          break
        }
        if (!/^[a-z][a-z0-9-]{0,31}$/.test(el.localName)) return null
        let index = 1
        for (let s = el.previousElementSibling; s; s = s.previousElementSibling) {
          if (s.localName === el.localName) index++
        }
        path.unshift(el.localName + ":nth-of-type(" + index + ")")
      }
      const selector = path.join(" > ")
      if (selector.length > 320 || document.querySelector(selector) !== element) return null
      return {selector, tag:element.localName}
    }
    function paint(target) {
      if (!inspecting && !target) { highlight.remove(); return }
      const cursor = inspecting === "text" ? "text" : "crosshair"
      highlight.textContent = (inspecting ? "*{cursor:" + cursor + "!important}" : "") +
        (target ? target.selector + "{outline:2px solid #6a50ed!important;outline-offset:2px!important;box-shadow:0 0 0 4px #775cf02b!important}" : "")
      if (!highlight.isConnected) document.head.append(highlight)
    }
    function color(value) {
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")
      ctx.fillStyle = value
      ctx.fillRect(0, 0, 1, 1)
      const pixel = ctx.getImageData(0, 0, 1, 1).data
      return pixel[3] ? "#" + Array.from(pixel.slice(0,3), n => n.toString(16).padStart(2, "0")).join("") : "transparent"
    }
    function selectionStyle(target) {
      const element = document.querySelector(target.selector)
      const css = getComputedStyle(element)
      const box = element.getBoundingClientRect()
      return {
        color:color(css.color), background:color(css.backgroundColor),
        size:Math.max(1, Math.round(parseFloat(css.fontSize))),
        radius:Math.round(parseFloat(css.borderTopLeftRadius)) || 0,
        bold:parseInt(css.fontWeight) >= 600,
        bottomHalf:box.top + box.height / 2 > innerHeight / 2
      }
    }
    function select(target) {
      inspecting = false
      paint(target)
      if (!target) style.textContent = originalCss
      port.postMessage({type:"selection", target, style:target ? selectionStyle(target) : null})
    }
    function labelAt(element) {
      if (!(element instanceof Element) || element.closest("svg,input,select,textarea,option,[aria-hidden=true]")) return
      const labels = [...element.childNodes].filter(n => n.nodeType === 3 && n.data.trim())
      if (labels.length !== 1) return
      const node = labels[0]
      if (react) {
        const source = element.getAttribute("data-mori-source")
        if (source) return {source, node}
      } else {
        const saved = staticText.get(node)
        if (saved && saved.before === node.data) return {source:saved.source, node}
      }
    }
    // Keep the app's DOM intact, including React node identity and event handlers.
    function beginEdit(target) {
      const el = target && document.querySelector(target.selector)
      const label = labelAt(el)
      inspecting = false
      paint(null)
      if (!label) return port.postMessage({type:"text", result:"dynamic"})
      const {source, node} = label
      const before = node.data
      const input = document.createElement("textarea")
      input.setAttribute("aria-label","修改文字")
      input.maxLength = 1000
      input.rows = 1
      input.value = before.trim()
      const css = getComputedStyle(el)
      const range = document.createRange()
      range.selectNodeContents(node)
      const position = () => {
        const box = range.getBoundingClientRect()
        const width = Math.max(32, Math.min(innerWidth - 16, Math.max(160, box.width + 28)))
        const left = Math.max(8, Math.min(box.left - 9, innerWidth - width - 8))
        input.style.width = width + "px"
        input.style.left = left + "px"
        input.style.height = "auto"
        const height = Math.min(Math.max(32, input.scrollHeight + 2), innerHeight - 16)
        input.style.height = height + "px"
        input.style.top = Math.max(8, Math.min(box.top - 6, innerHeight - height - 8)) + "px"
      }
      input.style.cssText = "all:initial;position:fixed;box-sizing:border-box;z-index:2147483647;padding:5px 8px;outline:2px solid #6a50ed;border-radius:5px;box-shadow:0 3px 16px #12102b22;cursor:text;white-space:pre-wrap;overflow-wrap:anywhere;background:white;color:#192336;overflow:auto;resize:none"
      input.style.fontFamily = css.fontFamily
      input.style.fontSize = css.fontSize
      input.style.fontWeight = css.fontWeight
      input.style.lineHeight = css.lineHeight
      document.body.append(input)
      const finish = (save, notify = true) => {
        if (!editor || editor.input !== input) return
        editor = null
        removeEventListener("scroll",position,true)
        removeEventListener("resize",position)
        input.remove()
        if (!notify) return
        if (!save || input.value === before.trim()) return port.postMessage({type:"text",result:"cancel"})
        const value = before.match(/^\s*/)[0] + input.value + before.match(/\s*$/)[0]
        port.postMessage({type:"text",result:"save",target,source,before,value})
      }
      editor = {input,finish}
      addEventListener("scroll",position,true)
      addEventListener("resize",position)
      input.addEventListener("input",position)
      input.addEventListener("blur",() => finish(true))
      position()
      input.focus({preventScroll:true})
      input.select()
    }
    addEventListener("pointerover", e => {
      if (inspecting) paint(inspecting === "text" && !labelAt(e.target) ? null : targetAt(e.target))
    }, true)
    addEventListener("pointerout", e => { if (inspecting && !e.relatedTarget) paint(null) }, true)
    addEventListener("keydown", e => {
      if (editor) {
        e.stopImmediatePropagation()
        if (!e.isComposing && (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey))) {
          e.preventDefault()
          editor.finish(e.key === "Enter")
        }
        return
      }
      if (e.key !== "Escape" || (!inspecting && !highlight.isConnected)) return
      e.stopImmediatePropagation()
      e.preventDefault()
      if (inspecting === "text") {
        inspecting = false
        paint(null)
        port.postMessage({type:"text",result:"cancel"})
      } else select(null)
    }, true)
    for (const type of ["pointerdown","pointerup","mousedown","mouseup","click"]) {
      addEventListener(type, e => {
        if (editor && e.target === editor.input) return
        if (!inspecting && !editor) return
        e.preventDefault()
        e.stopImmediatePropagation()
        if (editor) {
          if (type === "click") editor.finish(true)
          return
        }
        const target = targetAt(e.target)
        if (type === "click" || type === "pointerup" && e.target.matches?.(":disabled")) {
          if (inspecting === "text") beginEdit(target)
          else select(target)
        }
        else paint(target)
      }, true)
    }
    let failed = false
    function report(kind, line) {
      failed = true
      port.postMessage({type:"error", kind, line})
    }
    addEventListener("error", e => report(e.error instanceof SyntaxError ? "syntax" : "runtime", e.lineno))
    addEventListener("unhandledrejection", () => report("runtime"))
    port.onmessage = ({data}) => {
      // Some embedded browsers report the device width instead of the iframe width.
      if (data.width > 0) document.documentElement.style.maxWidth = data.width + "px"
      if (data.type === "resize") return
      if (data.type === "inspect") {
        editor?.finish(false,false)
        inspecting = data.enabled && data.mode
        style.textContent = originalCss
        paint(null)
        return
      }
      if (data.type === "preview") {
        style.textContent = data.css || originalCss
        return
      }
      if (data.type === "init") {
        rows = data.records
        react = data.react
        const template = document.createElement("template")
        template.innerHTML = data.html
        if (!react && data.editable) {
          const walker = document.createTreeWalker(template.content,NodeFilter.SHOW_TEXT)
          let index = 0, node
          while ((node = walker.nextNode())) staticText.set(node,{source:index++,before:node.data})
        }
        clean(template.content)
        // Never include IDs derived from live records in a selection.
        for (const el of template.content.querySelectorAll("[id]")) {
          if (/^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/.test(el.id)) staticIds.set(el, el.id)
        }
        document.body.append(template.content)
        style.textContent = originalCss = data.css
        document.head.append(style)
        const script = document.createElement("script")
        script.nonce = nonce
        script.textContent = data.js
        document.head.append(script)
        script.remove()
        // A hidden tab or candidate need not receive animation frames.
        setTimeout(() => {
          if (failed) return
          const body = document.body
          if (body.innerText.trim() || body.querySelector("input:not([type=hidden]),button,textarea,select,canvas,svg,img"))
            port.postMessage({type:"ready"})
          else report("empty")
        }, 40)
        return
      }
      const call = pending.get(data.request)
      if (!call) return
      pending.delete(data.request)
      if (data.error) call.reject(new Error(data.error))
      else { rows = data.records; call.resolve(rows) }
    }
  }, {once:true})
})()
</script></body></html>`}async function y(e,t,a,f,x,y,v){let j=(0,i.Y)(t),w=new Set,k=t.js;if(j)try{k=await async function(e,t){let[s,i]=await Promise.all([(n??=fetch("/mori-studio/mori-react.js",{signal:AbortSignal.timeout(18e3)}).then(async e=>{if(!e.ok)throw Error("React runtime unavailable");let t=await e.text();if(!t.includes("var MoriReact="))throw Error("Invalid React runtime");return t}).catch(()=>{throw n=void 0,Error("React 运行库加载失败，请检查网络后重新打开。")})).catch(e=>{throw new u(e.message)}),async function(e,t=new Set){let[{parse:n},{transform:s}]=await Promise.all([r.e(597).then(r.bind(r,7430)),r.e(426).then(r.bind(r,3426))]),i=n(e,{sourceType:"module",plugins:["typescript","jsx"]}),a=[],o=[i.program],l=!1;for(;o.length;){let e=o.pop();if("ExportDefaultDeclaration"===e.type&&(l=!0),"ImportDeclaration"===e.type&&!d.has(e.source.value)||"ExportAllDeclaration"===e.type||"ExportNamedDeclaration"===e.type&&e.source||"ImportExpression"===e.type||"Import"===e.type||"TSImportEqualsDeclaration"===e.type||"CallExpression"===e.type&&"Identifier"===e.callee.type&&"require"===e.callee.name)throw SyntaxError("仅支持 React 和项目自带的存储模块。");if("JSXAttribute"===e.type&&"data-mori-source"===e.name.name)throw SyntaxError("编辑器定位属性不可由项目设置。");if("JSXElement"===e.type){let{openingElement:r,children:n}=e,s=n.filter(e=>"JSXElement"!==e.type&&("JSXText"!==e.type||e.value.trim())),[i]=s;if("JSXIdentifier"===r.name.type&&/^[a-z]/.test(r.name.name)&&1===s.length&&("JSXText"===i.type||"JSXExpressionContainer"===i.type&&"StringLiteral"===i.expression.type)){let e=i.start+":"+i.end;t.add(e),a.push([r.name.end,' data-mori-source="'+e+'"'])}}for(let t of Object.values(e))if(Array.isArray(t))for(let e of t)e&&"string"==typeof e.type&&o.push(e);else t&&"string"==typeof t.type&&o.push(t)}if(!l)throw SyntaxError("App.tsx 缺少默认导出的 React 组件。");let c=e;for(let[e,t]of a.sort(([e],[t])=>t-e))c=c.slice(0,e)+t+c.slice(e);return s(c,{transforms:["typescript","jsx","imports"],jsxRuntime:"automatic",production:!0,filePath:"src/App.tsx"}).code}(e,t)]);return s+"\n;MoriReact.mount(function(exports,require){\n"+i+"\n});"}(t.js,w)}catch(e){if(e instanceof u||e instanceof h)throw e;throw new h("syntax",e?.loc?.line||null)}return new Promise((n,d)=>{let u=document.createElement("iframe");u.title=t.title,u.sandbox.add("allow-scripts"),u.referrerPolicy="no-referrer",u.style.cssText="position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden",u.inert=!0;let{port1:E,port2:A}=new MessageChannel,S=new ResizeObserver(()=>{let t=e.clientWidth;u.style.width=t?t+"px":"100%",t&&E.postMessage({type:"resize",width:t})}),N="starting",z=!1,C=!1,I=0,M=Promise.resolve(),T=window.setTimeout(()=>O(new h("timeout")),3e3);function P(){N="destroyed",window.clearTimeout(T),S.disconnect(),E.close(),u.remove()}function O(e){"starting"===N?(P(),d(e)):"destroyed"!==N&&x(e.message)}function R(e){z=e,u.inert=e||"active"!==N,u.style.pointerEvents=e?"none":""}function L(){"ready"===N&&(N="active",u.style.visibility="visible",R(z))}function D(){return"active"===N&&!z&&u.parentNode===e}function q(e,t="component"){"destroyed"!==N&&(I++,C=e&&t,E.postMessage({type:"inspect",enabled:e,mode:t}),e&&D()&&u.focus({preventScroll:!0}))}function _(e){D()&&"component"===C&&E.postMessage({type:"preview",css:e})}function Y(e){E.postMessage({request:e,error:"预览尚未就绪或正在切换版本。"})}E.onmessage=({data:e})=>{if(e&&"destroyed"!==N){if("error"===e.type)O(new h("syntax"===e.kind||"empty"===e.kind?e.kind:"runtime",Number.isSafeInteger(e.line)&&e.line>0?e.line:null));else if("ready"===e.type&&"starting"===N)N="ready",window.clearTimeout(T),n({activate:L,freeze:R,destroy:P,inspect:q,preview:_});else if("text"===e.type&&"text"===C&&D())!async function(e){let n=I;if(C=!1,"cancel"===e.result)return v?.(null);if("save"!==e.result)return v?.(null,"请选择静态文字。由数据生成的内容请在应用里修改。");try{let a=await async function(e,t,n){let a=l.safeParse(t);if(!a.success||!a.data.value.trim()||a.data.value.includes("\0"))throw Error("请输入 1 到 1000 个字符的文字。");let{source:d,before:u,value:p,target:m}=a.data;if(!(0,s.qD)(m))throw Error(c);if(p===u)return null;let{html:f,js:h,css:x}=e;if((0,i.Y)(e)){if("string"!=typeof d||!n.has(d))throw Error(c);let[e,t]=d.split(":").map(Number);if(t<=e||t>h.length)throw Error(c);let r=JSON.stringify(p).replaceAll("<","\\u003c");h=h.slice(0,e)+"{"+r+"}"+h.slice(t)}else{if("number"!=typeof d)throw Error(c);f=await async function(e,t,n,s){let{parseFragment:i}=await r.e(29).then(r.bind(r,5029)),a=[...i(e,{sourceCodeLocationInfo:!0}).childNodes].reverse();for(;a.length;){let r=a.pop();if("childNodes"in r&&a.push(...[...r.childNodes].reverse()),!("value"in r)||"#text"!==r.nodeName||0!=t--)continue;let i=r.sourceCodeLocation;if(!i||r.value!==n||/^(?:script|style|noscript|textarea|title|iframe|xmp|plaintext)$/i.test(r.parentNode?.nodeName||""))break;let o=s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");return e.slice(0,i.startOffset)+o+e.slice(i.endOffset)}throw Error(c)}(f,d,u,p)}let g="\n"+m.selector+" { white-space: pre-line; }";if(p.includes("\n")&&!x.includes(g)){let e="\n/* Mori \xb7 选区样式 */\n";x=x.includes(e)?x.replace(e,g+e):x+g}return(0,o.FG)({...e,html:f,js:h,css:x,summary:"已更新选中的静态文字。"})}(t,e,w);n===I&&D()&&v?.(a)}catch(e){n===I&&D()&&v?.(null,e instanceof Error?e.message:"无法修改这段文字。")}}(e);else if("selection"===e.type&&"component"===C&&D()){let t=(0,s.qD)(e.target)?e.target:null;C=!!t&&"component";let r=g.safeParse(e.style);y?.(t&&{selector:t.selector,tag:t.tag},r.data)}else if("write"===e.type&&Number.isSafeInteger(e.request)){if(!D())return Y(e.request);M=M.then(()=>(async function(e,r){if(!D())return Y(e);try{let n=function(e,t,r){let n;if(!e.length)throw Error("当前应用没有声明记录字段。");if(!p(r))throw Error("无效的记录操作。");let{op:s,id:i,values:a}=r;if("add"===s){let r=m(e,a,!1);n=[...t,{...r,id:crypto.randomUUID()}]}else if("update"===s||"remove"===s){let r=t.findIndex(e=>e.id===i);if(-1===r)throw Error("当前项目中没有这条记录，请刷新后重试。");if("remove"===s)return t.filter((e,t)=>t!==r);(n=t.slice())[r]={...t[r],...m(e,a,!0)}}else throw Error("无效的记录操作。");if(new TextEncoder().encode(JSON.stringify(n)).byteLength>262144)throw Error("记录超过 256 KiB，请缩短内容或移除旧记录。");return n}(t.fields,a,r);await f(n),a=n,E.postMessage({request:e,records:a})}catch(t){if("destroyed"===N)return;E.postMessage({request:e,error:"未保存，请重试。"}),x(t instanceof Error?t.message:"记录保存失败，请重试。")}})(e.request,e.change))}}},u.onload=()=>{u.onload=()=>O(new h("runtime")),u.contentWindow?.postMessage(null,"*",[A]);let{html:r,css:n}=t;E.postMessage({type:"init",html:r,css:n,js:k,records:a,width:e.clientWidth,react:j,editable:!!v})},u.srcdoc=b(),S.observe(e),e.append(u)})}},3238:(e,t,r)=>{"use strict";r.d(t,{D:()=>i});let n=`import { StrictMode } from 'react'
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
`};function i(e,t="local"){var r,o;let l,{title:c,js:d,css:u,fields:p}=e,m=c.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("%","&#37;");return{"src/App.tsx":d,"src/App.css":u,"src/main.tsx":n,"src/storage.ts":(r=p,o=t,l=r.map(({key:e,type:t,unit:r})=>({key:e,type:t,unit:r})),`// Changes to the field definition create a separate local data store.
const fields = ${JSON.stringify(l,null,2)} as const
type Types = { string: string; number: number; boolean: boolean }
export type Values = { [F in typeof fields[number] as F['key']]: Types[F['type']] }
export type Row = Values & { id: string }

const schema: readonly { key: string; type: keyof Types; unit: string }[] = fields
const key = ['mori:react', ${JSON.stringify(o)}, location.pathname, JSON.stringify(fields)].join(':')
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
`,"README.md":a}}let a=`# Mori 导出的 React 工程

本项目基于官方 create-vite 9.4.1 的 react-ts 模板。使用 Node.js 22.12+ 和 npm。
应用可独立运行，无需工作台或模型密钥。独立工程运行在自己的站点，运行前请检查生成的组件代码并使用虚构数据。

## 本地开发

在解压后的项目根目录执行以下命令，打开终端显示的本机地址。

\`\`\`sh
npm install
npm run dev
\`\`\`

- 在 src/App.tsx 中修改 React 组件，在 src/App.css 中调整样式。src/main.tsx 负责挂载页面。
- 运行 \`npm run typecheck\` 单独检查 TypeScript 类型。生成的代码可能需要补充或修正类型。
- 运行 \`npm run build\` 使用 Vite 打包，运行 \`npm run preview\` 预览生产构建。可将 dist/ 部署到静态站点。请通过 HTTP 或 HTTPS 访问。

## 本地数据

src/storage.ts 提供 api.records 及异步的 api.add、api.update、api.remove。每次写入返回新记录数组，供组件更新状态。
每个导出包拥有独立的本地数据空间，初始为空。工作台对话、记录及版本历史留在工作台。
记录保存在当前浏览器的 localStorage，限 256 KiB。域名、端口、路径或字段变化会切换数据空间。清理站点数据会移除记录。
`},8175:(e,t,r)=>{"use strict";r.d(t,{Bo:()=>h,O_:()=>f,qD:()=>a});let n="请选中预览里的一个元素，再试试“背景改成蓝色，白字，字号 20px，加粗，圆角 16px”或“加 2px 紫色边框”。",s=/^(?:#[A-Za-z_][A-Za-z0-9_-]{0,63}|body)(?: > [a-z][a-z0-9-]{0,31}:nth-of-type\([1-9]\d{0,5}\))*$/;function i(e){return"body"!==e&&e.length<=320&&s.test(e)}function a(e){if(!e||"object"!=typeof e)return!1;let{selector:t,tag:r}=e;return"string"==typeof t&&i(t)&&"string"==typeof r&&/^[a-z][a-z0-9-]{0,31}$/.test(r)&&(!t.includes(" > ")||t.split(" > ").at(-1).startsWith(r+":"))}let o={红:"#d63a34",橙:"#ff702d",黄:"#f3c443",绿:"#13815d",蓝:"#3768e5",紫:"#7c51d8",粉:"#e06198",青:"#047f88",黑:"#000000",白:"#ffffff",灰:"#64748b",棕:"#924f35",深蓝:"#193878",浅蓝:"#dbeafe",浅灰:"#e5e7eb",深灰:"#374151",浅绿:"#dcfce7",浅紫:"#ede9fe",透明:"transparent"},l={red:"红",orange:"橙",yellow:"黄",green:"绿",blue:"蓝",purple:"紫",pink:"粉",teal:"青",black:"黑",white:"白",gray:"灰",grey:"灰",brown:"棕",navy:"深蓝",transparent:"透明"},c=/#(?:[a-f\d]{6}|[a-f\d]{3})(?![\da-z])|深蓝|浅蓝|浅灰|深灰|浅绿|浅紫|透明|[红橙黄绿蓝紫粉青黑白灰棕]|\b(?:red|orange|yellow|green|blue|purple|pink|teal|black|white|gr[ae]y|brown|navy|transparent)\b/g,d={background:"背景色",color:"文字颜色","font-size":"字号","font-weight":"字重",border:"边框","border-radius":"圆角"},u="\n/* Mori \xb7 选区样式 */\n";function p(e){let t=new Map;for(let r of(e.split(u)[1]||"").split("\n")){let e=/^([^{}]+) \{ (.+) \}$/.exec(r);if(!e||!i(e[1]))continue;let n={};for(let t of e[2].split("; ")){let e=/^([a-z-]+): ([#a-zA-Z0-9 ]+) !important;?$/.exec(t);e&&Object.hasOwn(d,e[1])&&(n[e[1]]=e[2])}Object.keys(n).length&&t.set(e[1],n)}return t}function m(e,t){let r=Array.from(t,([e,t])=>e+" { "+Object.entries(t).map(([e,t])=>e+": "+t+" !important;").join(" ")+" }");return e.split(u)[0]+u+r.join("\n")}function f(e,t,r){if(!a(t))throw Error(n);let s=p(e.css),i=s.get(t.selector)||{},u=function(e,t,r){let n={};for(let s of t.toLowerCase().replace(/border[ -]?radius/g,"圆角").replace(/font[ -]?size/g,"字号").split(/[,，。；;、\n]|\b(?:and|with|on)\b|并且|同时/)){let t="",i=0;for(let r of s.matchAll(c)){let a=r[0],c=o[l[a]||a]||a,d=s.slice(i,r.index);i=r.index+a.length;let u=d.match(/背景|底色|文字|字体|文本|字色|字改|边框|描边|background|text|font|border/g)?.at(-1),p=s.slice(i).match(/^色?\s*(背景|底|文字|字体|字|文本|边框|描边|background|text|font|border)/);!u&&p&&(i+=p[0].length);let m=u||p?.[1];m&&/边框|描边|border/.test(m)?t=c:(m?/字|文本|text|font/.test(m):/^(h[1-6]|p|span|strong|small|label|a|b|em)$/.test(e))?n.color=c:n.background=c}if(/边框|描边|border/.test(s)){let e=Number(s.match(/(-?\d+)\s*(?:px|像素)/)?.[1]??"1");if(e<0||e>20)throw Error("边框宽度请使用 0 到 20px。");n.border=/取消|去掉|去除|删除|不要|无边框|none|remove|no border/.test(s)?"none":e+"px "+(/虚线|dashed/.test(s)?"dashed":"solid")+" "+(t||"currentColor")}if(/圆角|圆润|胶囊|直角|\bround|\bpill\b/.test(s)){let e=s.match(/(?:圆角|rounded|round)[^\d-]{0,8}(-?\d+)/)?.[1]??s.match(/(-?\d+)\s*(?:px|像素)?\s*(?:的)?(?:圆角|round)/)?.[1],t=/取消|去掉|去除|不要|直角|no round/.test(s)?0:Number(e??(/胶囊|pill/.test(s)?999:16));if(t<0||t>999)throw Error("圆角请使用 0 到 999px。");n["border-radius"]=t+"px"}let a=s.match(/(?:字号|字体|文字|文本|font|text)(?:大小|改成|改为|变成|设为|调整为|设置为|调到|为|到|to|of|is|[:：\s])*(-?\d+)/)?.[1]??s.match(/(-?\d+)\s*(?:px|像素|号)\s*(?:的)?(?:字体|文字|字|font|text)/)?.[1],d=/大一?点|放大|增大|加大|变大|更大|larger|bigger|increase/.test(s),u=/小一?点|缩小|减小|变小|更小|smaller|decrease/.test(s);if(a||(d||u)&&!/圆角|边框|border/.test(s)){let t=parseInt(r["font-size"])||("h1"===e?30:16),s=a?Number(a):t+(d?4:-2);if(s<8||s>128)throw Error("字号请使用 8 到 128px。");n["font-size"]=s+"px"}/加粗|粗体|粗一?点|bold/.test(s)&&(n["font-weight"]=/取消|不要|去掉|去除|不加粗|unbold|not bold|remove bold/.test(s)?"400":"700")}return n}(t.tag,r,i),f=Object.keys(u).filter(e=>i[e]!==u[e]);if(!f.length)throw Error("没有可应用的改动。"+n);return s.set(t.selector,{...i,...u}),{...e,css:m(e.css,s),summary:"已更新所选 "+t.tag+" 元素的"+f.map(e=>d[e]).join("、")+"。"}}function h(e,t){let r=p(e.css);return r.size?{...t,css:m(t.css,r)}:t}},8994:(e,t,r)=>{"use strict";let n;r.r(t),r.d(t,{default:()=>ez});var s=r(7979),i=r(7675),a=r(6921),o=r(5880),l=r(5256),c=r(4375),d=r(8571),u=r(386),p=r(945),m=r(7923),f=r(3581),h=r(9892),x=r(7891);let g=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;function b(e,t){return Error("string"==typeof e&&e.trim()?e:t)}function y(e){let t={file:"页面信息",content:"",count:e.length};try{let r=(0,x.parse)(e);if(!r||"object"!=typeof r)return t;for(let[t,n]of[["js",r.html?"app.js":"src/App.tsx"],["css",r.html?"style.css":"src/App.css"],["html","index.html"],["summary","应用说明"],["title","应用名称"]]){let s=r[t];if("string"==typeof s&&s)return{file:n,content:s.slice(-280),count:e.length}}}catch{}return t}var v=r(8175),j=r(9392),w=r(1328),k=r(7816);let E=()=>n??=(0,k.P2)("mori-studio",1,{upgrade(e){e.createObjectStore("projects",{keyPath:"id"})}});async function A(e){let t=(await E()).transaction("projects","readwrite"),r=await t.store.get(e.id);if((r?.revised??0)!==e.revised)throw await t.done,Error("另一个标签页已更新此项目，请刷新后继续。");return t}let S=e=>e instanceof DOMException?"浏览器存储不可用或空间不足，请检查站点权限。":e instanceof Error?e.message:"操作失败，请重试。",N=()=>crypto.randomUUID();var z=r(7170),C=r(186),I=r(9983),M=r(9170),T=r(4420),P=r(841),O=r(583),R=r(7100),L=r(7503),D=r(2964),q=r(7760),_=r(1450),Y=r(3476);let F=[{Icon:z.A,label:"旅行分账",text:"做一个多人旅行 AA 账本，添加同伴、选择垫付人并平均分摊。"},{Icon:C.A,label:"随手记账",text:"做一个随手记账本，可以记录项目、金额和分类，并支持删除。"},{Icon:I.A,label:"旅行清单",text:"做一个旅行清单，可以添加、勾选和删除行李物品。"},{Icon:M.A,label:"专注计时",text:"做一个 25 分钟的专注计时器，支持暂停和重置。"},{Icon:T.A,label:"习惯打卡",text:"做一个每日习惯打卡工具，可以添加习惯、打卡和查看连续天数。"}];function Z({studio:e,small:t=!1}){let[r,n]=(0,i.useState)(!1),a=(0,i.useRef)(null),o=(0,i.useRef)(null);(0,i.useEffect)(()=>{let e=e=>{o.current?.contains(e.target)||n(!1)},t=e=>{"Escape"===e.key&&n(!1)};return r&&(document.addEventListener("pointerdown",e),document.addEventListener("keydown",t)),()=>{document.removeEventListener("pointerdown",e),document.removeEventListener("keydown",t)}},[r]),(0,i.useEffect)(()=>{t&&e.target&&"chat"===e.screen&&a.current?.focus()},[e.target,t,e.screen]);let l=!!e.stage,c=l&&"正在保存"!==e.stage;return(0,s.jsxs)("div",{className:t?"composer small":"composer",children:[(0,s.jsxs)("div",{className:"input-box",children:[e.target&&(0,s.jsxs)("div",{className:"picked",title:e.target.selector,children:[(0,s.jsx)(P.A,{size:14}),(0,s.jsxs)("span",{children:["已选择 ",e.target.tag]}),(0,s.jsx)("code",{children:e.target.selector}),(0,s.jsx)("button",{title:"清除选区","aria-label":"清除选区",onClick:()=>e.inspect(!1),disabled:l,children:(0,s.jsx)(p.A,{size:14})})]}),(0,s.jsx)("textarea",{"aria-label":t?"描述修改需求":"描述应用需求",ref:a,disabled:l,value:e.prompt,maxLength:800,onChange:t=>{e.setPrompt(t.target.value),e.setError("")},onKeyDown:t=>{"Enter"!==t.key||t.shiftKey||t.nativeEvent.isComposing||229===t.keyCode||(t.preventDefault(),e.generate())},placeholder:e.target?"描述要对所选元素做的修改…":t?"告诉 Mori 你想修改什么…":"描述你的想法，比如「帮我做一个旅行清单」"}),(0,s.jsxs)("div",{className:"input-tools",children:[(0,s.jsxs)("div",{className:"mode-menu",ref:o,children:[(0,s.jsxs)("button",{type:"button",className:"mode","aria-expanded":r,onClick:()=>n(!r),disabled:l,children:["local"===e.mode?(0,s.jsx)(O.A,{size:16}):(0,s.jsx)(R.A,{size:16}),"local"===e.mode?"本地规则":e.service.model||"AI 模型",(0,s.jsx)(L.A,{size:14})]}),r&&(0,s.jsxs)("div",{className:"modes",children:[(0,s.jsx)("strong",{children:"生成方式"}),(0,s.jsxs)("button",{disabled:!e.service.enabled,onClick:()=>{e.setMode("cloud"),n(!1)},children:[(0,s.jsx)(R.A,{size:17}),(0,s.jsxs)("span",{children:[e.service.model||"AI 模型",(0,s.jsx)("small",{children:e.service.enabled?"生成 React + TypeScript 工程。需求和代码将发送给模型服务。":e.service.reason||"正在检查服务…"})]}),"cloud"===e.mode&&(0,s.jsx)(f.A,{size:15})]}),(0,s.jsxs)("button",{onClick:()=>{e.setMode("local"),n(!1)},children:[(0,s.jsx)(O.A,{size:17}),(0,s.jsxs)("span",{children:["本地规则",(0,s.jsx)("small",{children:"无需模型，支持分账、记账、清单、计时和打卡。"})]}),"local"===e.mode&&(0,s.jsx)(f.A,{size:15})]})]})]}),(0,s.jsxs)("div",{className:"input-end",children:[l?(0,s.jsxs)("span",{className:"stage",role:"status",children:[(0,s.jsx)(D.A,{size:15}),e.stage]}):e.prompt.length>650?(0,s.jsxs)("span",{children:[e.prompt.length,"/800"]}):null,(0,s.jsx)("button",{className:"send",title:l?"停止生成":t?"提交修改":"开始生成","aria-label":l?"停止生成":t?"提交修改":"开始生成",disabled:l?!c:!e.prompt.trim()||!e.ready||e.inspecting,onClick:()=>l?e.cancel():e.generate(),children:l?(0,s.jsx)(q.A,{size:15,fill:"currentColor"}):(0,s.jsx)(_.A,{size:t?19:23,strokeWidth:2.2})})]})]})]}),!t&&!e.building&&(0,s.jsx)("div",{className:"examples",children:F.map(({Icon:t,label:r,text:n})=>(0,s.jsxs)("button",{disabled:l,onClick:()=>{e.setError(""),e.setPrompt(n),a.current?.focus()},children:[(0,s.jsx)(t,{size:16}),r]},r))})]})}function $({studio:e}){return e.error?(0,s.jsxs)("div",{role:"alert",className:"error",children:[(0,s.jsx)(Y.A,{size:16}),(0,s.jsx)("span",{children:e.error}),(0,s.jsx)("button",{"aria-label":"关闭提示",onClick:()=>e.setError(""),children:(0,s.jsx)(p.A,{size:16})})]}):null}var X=r(2852),J=r(1170);function W({steps:e}){return(0,s.jsx)("ol",{className:"steps",children:e.map(({label:e,detail:t,failed:r},n)=>(0,s.jsxs)("li",{className:r?"failed":"",children:[r?(0,s.jsx)(X.A,{size:14}):(0,s.jsx)(f.A,{size:14}),(0,s.jsx)("span",{children:e}),(0,s.jsx)("small",{children:t})]},n))})}function V({log:e}){return(0,s.jsxs)("details",{className:"trace",children:[(0,s.jsxs)("summary",{children:[(0,s.jsx)(J.A,{size:14}),"执行记录"," ",(0,s.jsxs)("span",{children:[e.steps.length," 步 \xb7"," ",e.elapsed<1e3?e.elapsed+" ms":(e.elapsed/1e3).toFixed(1)+" s"]}),(0,s.jsx)(L.A,{size:13})]}),(0,s.jsx)(W,{steps:e.steps}),e.usage&&(0,s.jsxs)("div",{className:"usage",children:["输入 ",e.usage.inputTokens.toLocaleString("zh-CN")," \xb7 输出"," ",e.usage.outputTokens.toLocaleString("zh-CN")," tokens",e.steps.some(e=>e.failed)?"（含修复）":""]})]})}function H({studio:e}){return e.building?(0,s.jsxs)("div",{className:"progress",children:[(0,s.jsx)(W,{steps:e.steps}),(0,s.jsxs)("div",{className:"receiving",role:"status",children:[(0,s.jsx)(D.A,{size:14}),e.stage,e.draft&&(0,s.jsxs)("small",{children:[e.draft.file," \xb7 ",e.draft.count," 字符"]})]}),e.draft?.content&&(0,s.jsx)("pre",{children:e.draft.content.split("\n").slice(-4).join("\n").slice(-155)})]}):null}var B=r(3187),U=r(2726),G=r(6880),K=r(1386),Q=r(2674),ee=r(8730),et=r(3139),er=r(6224),en=r(1190),es=r(8621),ei=r(1303),ea=r(3340),eo=r(785),el=r(3901),ec=r(4781),ed=r(9843),eu=r(4786),ep=r(3238),em=r(4676),ef=r(710),eh=r(1216),ex=r(8619),eg=r(6237);r(9798);let eb=["#1c2925","#ffffff","#1b785a","#4e60d5","#f3793a","#ffd766"];function ey({label:e,value:t,set:r}){let n="背景色"===e?["transparent",...eb.slice(1)]:eb;return(0,s.jsxs)("div",{className:"ve-paint",role:"group","aria-label":e+"设置",children:[(0,s.jsx)("span",{children:e}),(0,s.jsxs)("label",{className:"ve-custom",title:"自定义颜色",children:[(0,s.jsx)("i",{style:{backgroundColor:t}}),(0,s.jsx)("input",{type:"color","aria-label":e,value:"transparent"===t?"#ffffff":t,onChange:e=>r(e.target.value)}),"transparent"===t?"透明":t.toUpperCase()]}),(0,s.jsx)("div",{className:"ve-palette",children:n.map(n=>{let i="transparent"===n?"透明":n.toUpperCase();return(0,s.jsx)("button",{type:"button",title:i,"aria-label":e+" "+i,"aria-pressed":t.toLowerCase()===n,onClick:()=>r(n),children:(0,s.jsx)("i",{style:{backgroundColor:n}})},n)})})]})}function ev({studio:e,editInChat:t,original:r}){let[n,a]=(0,i.useState)(r),[o,l]=(0,i.useState)(!1),c=e=>[e.color!==r.color&&"文字改成 "+e.color,e.background!==r.background&&"背景改成 "+("transparent"===e.background?"透明":e.background),e.size!==r.size&&"字号 "+e.size+"px",e.radius!==r.radius&&"圆角 "+e.radius+"px",e.bold!==r.bold&&(e.bold?"加粗":"取消加粗")].filter(Boolean).join("，"),d=e=>(e.size===r.size||Number.isInteger(e.size)&&e.size>=8&&e.size<=128)&&(e.radius===r.radius||Number.isInteger(e.radius)&&e.radius>=0&&e.radius<=999);function u(t){let r={...n,...t};a(r),d(r)&&e.previewStyle(c(r))}let m=c(n);return o?(0,s.jsxs)("div",{className:"ve-dock ve-float",children:[(0,s.jsxs)("button",{onClick:()=>l(!1),children:[(0,s.jsx)(em.A,{size:17}),"组件样式"]}),(0,s.jsx)("button",{title:"清除选区","aria-label":"结束编辑",onClick:()=>e.inspect(!1),children:(0,s.jsx)(p.A,{size:16})})]}):(0,s.jsxs)("form",{className:"ve-panel ve-float"+(r.bottomHalf?" ve-above":""),"aria-label":"组件样式",onSubmit:t=>{t.preventDefault(),m&&d(n)&&e.applyStyle(m)},children:[(0,s.jsxs)("div",{className:"ve-head",children:[(0,s.jsx)(em.A,{size:16}),(0,s.jsx)("strong",{children:"组件样式"}),(0,s.jsx)("code",{title:e.target?.selector,children:e.target?.tag}),(0,s.jsxs)("button",{type:"button",onClick:()=>e.inspect(!0,"component"),children:[(0,s.jsx)(ef.A,{size:14}),"重新选择"]})]}),(0,s.jsx)(ey,{label:"文字颜色",value:n.color,set:e=>u({color:e})}),(0,s.jsx)(ey,{label:"背景色",value:n.background,set:e=>u({background:e})}),(0,s.jsxs)("div",{className:"ve-metrics",children:[["size","radius"].map(e=>{let t="size"===e?"字号":"圆角";return(0,s.jsxs)("label",{children:[t,(0,s.jsxs)("span",{children:[(0,s.jsx)("input",{type:"number",inputMode:"numeric","aria-label":t,min:n[e]===r[e]?void 0:8*("size"===e),max:n[e]===r[e]?void 0:"size"===e?128:999,required:!0,value:Number.isNaN(n[e])?"":n[e],onChange:t=>u({[e]:t.target.valueAsNumber})}),"px"]})]},e)}),(0,s.jsx)("button",{type:"button","aria-pressed":n.bold,onClick:()=>u({bold:!n.bold}),title:"加粗","aria-label":"加粗",children:(0,s.jsx)(eh.A,{size:16})})]}),(0,s.jsxs)("div",{className:"ve-footer",children:[m?(0,s.jsxs)("button",{type:"button",onClick:()=>u(r),children:[(0,s.jsx)(en.A,{size:14}),"重置"]}):(0,s.jsxs)("button",{type:"button",onClick:()=>{l(!0),t()},children:[(0,s.jsx)(ex.A,{size:15}),"在对话中修改"]}),(0,s.jsx)("button",{type:"button",onClick:()=>e.inspect(!1),children:"取消"}),(0,s.jsxs)("button",{type:"submit",disabled:!m||!d(n),children:[(0,s.jsx)(f.A,{size:14}),"应用"]})]})]})}function ej({studio:e}){let t="text"===e.inspectionMode;return(0,s.jsxs)("div",{className:"ve-hint",children:[t?(0,s.jsx)(eg.A,{size:15}):(0,s.jsx)(ef.A,{size:15}),(0,s.jsx)("span",{role:"status",children:t?"点击静态文字，按回车或点空白处保存":"点选预览中的组件，调整外观或发起对话"}),(0,s.jsxs)("button",{onPointerDown:e=>e.preventDefault(),onClick:()=>e.inspect(!1),"aria-label":"取消",title:"取消选择（Esc）",children:["取消 ",(0,s.jsx)("kbd",{children:"Esc"})]})]})}function ew({studio:e,editInChat:t}){let[r,n]=(0,i.useState)(!1);return e.stage||e.inspecting?null:e.target&&e.selectionStyle?(0,s.jsx)(ev,{original:e.selectionStyle,studio:e,editInChat:t},e.target.selector):r?(0,s.jsx)("div",{className:"ve-dock ve-float ve-folded",children:(0,s.jsx)("button",{title:"展开编辑工具","aria-label":"展开编辑工具",onClick:()=>n(!1),children:(0,s.jsx)(em.A,{size:18})})}):(0,s.jsxs)("div",{className:"ve-dock ve-float",role:"group","aria-label":"可视化编辑",children:[(0,s.jsxs)("button",{onClick:()=>e.inspect(!0,"component"),title:"选择组件，调整颜色、字号与圆角",children:[(0,s.jsx)(ef.A,{size:17}),"编辑组件"]}),(0,s.jsxs)("button",{onClick:()=>e.inspect(!0,"text"),title:"点击预览中的文字，直接修改",children:[(0,s.jsx)(eg.A,{size:17}),"修改文字"]}),(0,s.jsx)("button",{title:"收起编辑工具","aria-label":"收起编辑工具",onClick:()=>n(!0),children:(0,s.jsx)(es.A,{size:16})})]})}let ek=(0,eu.default)(()=>r.e(276).then(r.bind(r,2276)),{loadableGenerated:{webpack:()=>[2276]},loading:()=>(0,s.jsx)("p",{className:"empty",children:"正在对比版本…"})});function eE({artifact:e}){let t=(0,j.Y)(e)?(0,ep.D)(e):{"app.html":e.html,"app.css":e.css,"app.js":e.js},[r,n]=(0,i.useState)(Object.keys(t)[0]),a=r in t?r:Object.keys(t)[0],[o,l]=(0,i.useState)("复制"),c=(0,i.useRef)(null);return(0,s.jsxs)("div",{className:"source",children:[(0,s.jsxs)("div",{className:"files",children:[(0,s.jsx)("div",{className:"file-list",children:Object.keys(t).map(e=>(0,s.jsxs)("button",{className:a===e?"selected":"",onClick:()=>n(e),children:[(0,s.jsx)(B.A,{size:14}),e.replace(/^src\//,"")]},e))}),(0,s.jsxs)("button",{className:"copy","aria-label":o,onClick:async function(){try{await navigator.clipboard.writeText(t[a]),l("已复制")}catch{let e=window.getSelection();e&&c.current&&e.selectAllChildren(c.current),l("请手动复制")}setTimeout(()=>l("复制"),1700)},children:["已复制"===o?(0,s.jsx)(f.A,{size:15}):(0,s.jsx)(U.A,{size:15}),(0,s.jsx)("span",{children:o})]})]}),(0,s.jsx)("pre",{children:(0,s.jsx)("code",{ref:c,children:t[a]||"此文件为空"})},a)]})}function eA({studio:e,history:t}){let n,a=e.project,o=a&&(0,h.XZ)(a),[l,c]=(0,i.useState)(!1),[d,u]=(0,i.useState)(!1),p="compare"===e.screen,[m,x]=(0,i.useState)(!1),[g,b]=(0,i.useState)(!1),y=(0,i.useRef)(null);(0,i.useLayoutEffect)(()=>{y.current&&(y.current.scrollTop=y.current.scrollHeight)},[o?.id,e.screen,!!e.prompt,!!e.stage]),(0,i.useEffect)(()=>{x(!1),b(!1)},[a?.id]),(0,i.useEffect)(()=>{let t=t=>{"Escape"!==t.key||e.inspecting||e.target||b(!1)};return window.addEventListener("keydown",t),()=>window.removeEventListener("keydown",t)},[e.inspecting,e.target]);let v="code"===e.screen,w=a&&a.versions.length>1,k=w&&(0,s.jsxs)("button",{className:p?"selected":"",onClick:()=>{e.inspect(!1),e.setScreen("compare")},children:[(0,s.jsx)(G.A,{size:15}),"对比"]}),E=e.target?"背景改成蓝色，白字，圆角 16px":o&&"local"===e.mode&&"cloud"===o.mode?"":o?(n=o.artifact).html.includes('data-kind="split"')?n.html.includes('data-settle="1"')?"把主题色改成蓝色":"显示结算建议，列出谁该转给谁":"cloud"===o.mode?"把应用改为深色模式，保留原有功能":n.html.includes('data-local="ledger')&&!n.html.includes('id="total"')?"增加总支出和分类筛选":n.html.includes('data-local="timer')&&!n.html.includes(' 15"')?"把计时改成 15 分钟":/data-local="(travel|todo|habit)/.test(n.html)&&!n.html.includes('id="filter"')?"增加未完成筛选":n.css.includes("dark;")?"切换到浅色模式":"把主色改成蓝色，切换到深色模式":"";return(0,s.jsxs)("main",{className:"workspace "+(g?"zoom ":"")+"view-"+e.screen,hidden:!a,children:[(0,s.jsxs)("div",{className:"mobile-tabs",children:[(0,s.jsxs)("button",{className:"chat"===e.screen?"selected":"",onClick:()=>{e.inspecting&&e.inspect(!1),e.setScreen("chat")},children:[(0,s.jsx)(K.A,{size:15}),"对话"]}),(0,s.jsxs)("button",{className:"preview"===e.screen?"selected":"",onClick:()=>e.setScreen("preview"),children:[(0,s.jsx)(Q.A,{size:15}),"预览"]}),(0,s.jsxs)("button",{className:v?"selected":"",onClick:()=>{e.inspect(!1),e.setScreen("code")},children:[(0,s.jsx)(ee.A,{size:15}),"代码"]}),k]}),o&&a&&(0,s.jsxs)("aside",{className:"conversation",children:[(0,s.jsxs)("div",{className:"chat-heading",children:[(0,s.jsx)("b",{children:"项目对话"}),(0,s.jsxs)("button",{onClick:t,children:[(0,s.jsx)(et.A,{size:15}),"版本历史"]})]}),(0,s.jsx)("div",{className:"thread",ref:y,children:a.versions.map((t,r)=>{let n=t.id===a.active,i=a.versions.findIndex(e=>e.id===t.parent);return(0,s.jsxs)("div",{className:"exchange",children:[i>=0&&i!==r-1&&(0,s.jsxs)("small",{className:"branch",children:["从 V",i+1," 继续修改"]}),(0,s.jsx)("div",{className:"bubble",children:t.prompt}),(0,s.jsxs)("div",{className:"bot",children:[(0,s.jsx)("i",{className:"logo"}),"Mori ",(0,s.jsx)("span",{children:t.engine})]}),(0,s.jsx)("p",{children:t.artifact.summary}),t.log&&(0,s.jsx)(V,{log:t.log}),(0,s.jsxs)("button",{className:"version "+(n?"now":""),title:n?"当前版本":"切换到此版本，保留当前数据",disabled:!!e.stage||n,onClick:()=>e.open(a,t.id),children:[(0,s.jsx)(er.A,{size:19}),(0,s.jsxs)("span",{children:["V",r+1," \xb7 ",t.artifact.title]}),n?(0,s.jsx)("small",{children:"当前版本"}):(0,s.jsx)(en.A,{size:15})]})]},t.id)})}),(0,s.jsxs)("div",{className:"bottom-chat",children:[(0,s.jsx)(H,{studio:e}),(0,s.jsx)($,{studio:e}),!e.prompt&&!e.stage&&E&&(0,s.jsxs)("button",{className:"suggest",onClick:()=>e.setPrompt(E),children:[E,(0,s.jsx)(es.A,{size:14})]}),(0,s.jsx)(Z,{studio:e,small:!0})]})]}),(0,s.jsxs)("section",{className:"pane",children:[(0,s.jsxs)("div",{className:"bar",children:[(0,s.jsxs)("div",{className:"view-tabs",children:[(0,s.jsxs)("button",{className:v||p?"":"selected",onClick:()=>e.setScreen("preview"),children:[(0,s.jsx)(Q.A,{size:16}),"预览"]}),(0,s.jsxs)("button",{className:v?"selected":"",onClick:()=>{e.inspect(!1),e.setScreen("code")},children:[(0,s.jsx)(ee.A,{size:16}),"代码"]}),k]}),(0,s.jsxs)("div",{className:"tools",children:[!v&&!p&&(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)("button",{className:m?"":"lit",title:"桌面视图","aria-label":"桌面视图",onClick:()=>x(!1),children:(0,s.jsx)(ei.A,{size:17})}),(0,s.jsx)("button",{className:m?"lit":"",title:"手机视图","aria-label":"手机视图",onClick:()=>x(!0),children:(0,s.jsx)(ea.A,{size:17})}),(0,s.jsx)("i",{}),(0,s.jsx)("button",{title:"刷新预览","aria-label":"刷新预览",disabled:!!e.stage,onClick:()=>a&&e.open(a),children:(0,s.jsx)(eo.A,{size:16})})]}),(0,s.jsxs)("button",{className:"export",onClick:async function(){if(o&&!l){c(!0);try{let{downloadApp:e}=await Promise.all([r.e(518),r.e(252)]).then(r.bind(r,3252));e(o.artifact),u(!0),window.setTimeout(()=>u(!1),2200)}catch{e.setError("导出失败，请重试。")}finally{c(!1)}}},disabled:l,"aria-label":"导出应用",title:o&&(0,j.Y)(o.artifact)?"导出 Vite + React 工程，解压后执行 npm install 和 npm run dev":"下载可独立运行的 ZIP，不包含业务记录",children:[d?(0,s.jsx)(f.A,{size:16}):(0,s.jsx)(el.A,{size:16}),(0,s.jsx)("span",{children:d?"已生成 ZIP":l?"打包中":"导出应用"})]}),(0,s.jsx)("button",{title:g?"退出全屏":"全屏预览","aria-label":g?"退出全屏":"全屏预览",onClick:()=>b(!g),children:g?(0,s.jsx)(ec.A,{size:16}):(0,s.jsx)(ed.A,{size:16})})]})]}),(0,s.jsxs)("div",{className:"canvas "+(m?"phone ":"")+(v||p?"invisible":""),children:[(0,s.jsx)("div",{className:"viewport",ref:e.host}),o&&!v&&!p&&(0,s.jsx)(ew,{studio:e,editInChat:function(){b(!1),window.matchMedia("(max-width:740px)").matches&&e.setScreen("chat"),requestAnimationFrame(()=>document.querySelector(".bottom-chat textarea")?.focus())}},o.id)]}),p&&w&&o&&(0,s.jsx)(ek,{project:a,version:o},o.id),v&&o&&(0,s.jsx)(eE,{artifact:o.artifact}),a&&(e.inspecting?(0,s.jsx)(ej,{studio:e}):(0,s.jsxs)("div",{className:"status",children:[(0,s.jsxs)("span",{children:[(0,s.jsx)("i",{}),e.memory?"内存模式 \xb7 刷新后丢失":e.saving?"正在保存":"已保存到本机"]}),(0,s.jsxs)("span",{children:[(0,j.Y)(o.artifact)&&"React \xb7 ","V",a.versions.indexOf(o)+1," \xb7"," ",a.records.length," 条记录"]})]}))]})]})}let eS=e=>new Date(e).toLocaleString("zh-CN",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}),eN={help:"使用指南",projects:"我的项目",history:"版本历史"};function ez(){let e=function(){let e=(0,i.useRef)(null),t=(0,i.useRef)(null),n=(0,i.useRef)(null),s=(0,i.useRef)(null),a=(0,i.useRef)(Promise.resolve()),[o,l]=(0,i.useState)(null),[c,d]=(0,i.useState)([]),[u,p]=(0,i.useState)(""),[m,f]=(0,i.useState)(""),[x,k]=(0,i.useState)(""),[z,C]=(0,i.useState)(!1),[I,M]=(0,i.useState)({enabled:!1,model:null}),[T,P]=(0,i.useState)("local"),[O,R]=(0,i.useState)(!1),[L,D]=(0,i.useState)(!1),[q,_]=(0,i.useState)("preview"),[Y,F]=(0,i.useState)(!1),[Z,$]=(0,i.useState)("component"),[X,J]=(0,i.useState)(null),[W,V]=(0,i.useState)(null),[H,B]=(0,i.useState)([]),[U,G]=(0,i.useState)(null),[K,Q]=(0,i.useState)(!1);function ee(e,r="component"){t.current?.preview(""),t.current?.inspect(e,r),e&&p(""),$(r),J(null),F(e),V(null),e&&_("preview")}function et(e,t){!s.current&&(J(e?t??null:null),V(e),F(!1),e&&(p(""),_("preview")))}function er(e){var t;n.current=e,l(e),t=e?.id??null,history.replaceState(null,"",t?"#"+t:location.pathname),e&&d(t=>[e,...t.filter(t=>t.id!==e.id)])}async function en(e){er(z?{...e,updated:Date.now(),revised:e.revised+1}:await async function(e){let t=await A(e),r={...e,revised:e.revised+1,updated:Date.now()};return await t.store.put(r),await t.done,r}(e))}function es(e){if(!n.current)return Promise.reject(Error("请重新打开项目。"));D(!0);let t=en({...n.current,records:e}).finally(()=>D(!1));return a.current=t.catch(()=>{}),t}async function ei(r,i,a,o){let l=(0,h.XZ)(r);if(r.records.length&&n.current?.id===r.id&&!(0,h.l1)((0,h.XZ)(n.current).artifact.fields,l.artifact.fields))throw Error("这个版本的数据字段不兼容。已保留当前应用和记录，请新建项目。");k("正在启动预览");let c=await (0,w._i)(e.current,l.artifact,r.records,es,p,et,(e,t)=>{!s.current&&n.current?.active===l.id&&(ee(!1),t?p(t):e&&el(e,"修改文字","直接修改预览文字"))});try{a.throwIfAborted(),o?.(),k("正在保存"),i?await en(r):er(r),t.current?.destroy(),V(null),J(null),F(!1),t.current=c,c.activate(),_("preview"),p("")}catch(e){throw c.destroy(),e}}async function ea(e){if(s.current)return;let r=new AbortController;s.current=r,B([]),G(null),p("");try{await e(r.signal)}catch(e){r.signal.aborted||p(S(e))}finally{s.current===r&&(t.current?.freeze(!1),s.current=null,k(""),Q(!1),G(null))}}async function eo(){t.current?.freeze(!0),await a.current}function el(e,t,r,s){let i=n.current?.active;return ea(async a=>{let o=performance.now();k("正在应用修改"),await eo(),a.throwIfAborted();let l=n.current;if(!l||l.active!==i)throw Error("当前版本已变化，请重新点选。");let c={parent:l.active,created:Date.now(),id:N(),mode:(0,h.XZ)(l).mode,engine:"可视化编辑",prompt:r,artifact:(0,h.FG)(e)},d="修改文字"===t?(0,j.Y)(e)?"src/App.tsx":"app.html":(0,j.Y)(e)?"src/App.css":"app.css";await ei({...l,active:c.id,versions:[...l.versions,c]},!0,a,()=>{c.log={elapsed:Math.round(performance.now()-o),target:s,steps:[{label:t,detail:d},{label:"沙箱启动成功",detail:l.records.length+" 条记录"}]}})})}function ec(e,t,r=I.enabled){return ea(async s=>{k("正在读取项目"),await eo();let i=n.current?.id!==e.id,a=n.current?.id===e.id?n.current:e,o=t?{...a,active:t}:a;await ei(o,!!t,s),(i||t)&&f(""),P(r?(0,h.XZ)(o).mode:"local")})}function ed(){s.current||L||(t.current?.destroy(),t.current=null,ee(!1),er(null),f(""),p(""),_("preview"),P(I.enabled?"cloud":"local"))}return(0,i.useEffect)(()=>{if(!Y&&!W)return;let e=e=>{"Escape"===e.key&&ee(!1)};return window.addEventListener("keydown",e),()=>window.removeEventListener("keydown",e)},[Y,W]),(0,i.useEffect)(()=>{let e=!1,r=Promise.resolve({enabled:!1,model:null,reason:"静态体验版仅支持本地规则。"});return Promise.all([(async function(){return(await (await E()).getAll("projects")).sort((e,t)=>t.updated-e.updated)})().catch(()=>null),r]).then(([t,r])=>{if(e)return;C(!t),d(t||[]),M(r),P(r.enabled?"cloud":"local"),R(!0);let n=t?.find(e=>e.id===location.hash.slice(1));n&&ec(n,void 0,r.enabled)}),()=>{e=!0,s.current?.abort(),t.current?.destroy()}},[]),{project:o,list:c,host:e,open:ec,openExample:function(e="score"){if(O&&!n.current)return ea(async t=>{k("正在打开示例");let n="trip"===e?(await r.e(981).then(r.bind(r,7981))).tripExample():(await r.e(560).then(r.bind(r,6560))).showcase();await ei(n,!0,t),P(I.enabled?"cloud":"local"),f("")})},generate:function(){let e=m.trim();if(e&&O&&!Y)return t.current?.preview(""),ea(async s=>{let i,a=n.current,o=a?(0,h.XZ)(a).artifact:null;if("cloud"===T&&!I.enabled)throw Error(I.reason||"当前模型服务未启用。");Q(!0);let l=performance.now(),c=[],d=0,u=0,p=(e,t,r)=>{c.push({label:e,detail:t,failed:r}),B([...c])};p(a?"读取当前版本":"接收需求",a?"V"+(a.versions.findIndex(e=>e.id===a.active)+1):e.length+" 字"),W&&p("定位选中元素",W.tag);let m={requestId:N(),prompt:e,base:o,...W?{target:W}:{}};async function x(t){let n;if(k(t.repair?"正在修复代码":"cloud"===T?"模型正在生成":"正在构建应用"),G(null),"cloud"===T)d++,n=await async function(e,t,r,n){let s=AbortSignal.timeout(195e3),i=AbortSignal.any([s,t]);try{let t=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json",Accept:"text/event-stream"},body:JSON.stringify(e),signal:i});return await async function(e,t,r,n,s){function i(e){if(!n||null==e)return;let t=h.uX.safeParse(e);t.success&&n(t.data)}if(202===e.status){let n=await e.json().catch(()=>null);if("string"!=typeof n?.job||!g.test(n.job))throw Error("未收到有效的生成任务编号，请重试。");if(n.requestId!==t)throw Error("生成任务已变化，请重试。");return async function(e,t,r,n,s){let i={"X-Mori-Job":e},a="";try{for(;;){await function(e){return new Promise((t,r)=>{e.throwIfAborted();let n=setTimeout(()=>{e.removeEventListener("abort",s),t()},2e3);function s(){clearTimeout(n),r(e.reason)}e.addEventListener("abort",s,{once:!0})})}(r);let e=await fetch("/api/generate",{method:"GET",headers:i,cache:"no-store",signal:r}),o=await e.json().catch(()=>null);if(r.throwIfAborted(),o?.requestId!=null&&o.requestId!==t)throw Error("生成任务已变化，请重试。");if(!e.ok){o?.requestId===t&&s(o.usage);let r=404===e.status||410===e.status;throw b(o?.message,r?"生成任务已过期，请重新生成。":"无法获取生成进度，请稍后重试。")}if(200!==e.status||o?.requestId!==t)throw Error("生成进度格式有误，请重试。");if("start"!==o.type){if("delta"===o.type&&"string"==typeof o.text){if(o.text.length>98304)throw Error("生成结果过长，请精简需求。");o.text!==a&&n(y(o.text)),a=o.text;continue}if(("done"===o.type||"error"===o.type)&&s(o.usage),"done"===o.type)return(0,h.FG)(o.artifact);if("error"===o.type)throw b(o.message,"生成失败，请重试。");throw Error("无法识别生成进度，请重试。")}}}finally{r.aborted&&fetch("/api/generate",{method:"DELETE",headers:i,keepalive:!0}).catch(()=>{})}}(n.job,t,s??AbortSignal.timeout(195e3),r,i)}if(!e.ok||!e.headers.get("content-type")?.includes("text/event-stream")){let r=await e.json().catch(()=>null);if(r?.requestId===t&&i(r.usage),!e.ok||!r?.ok||r.requestId!==t)throw b(r?.message,"服务暂时不可用，请稍后重试。");return(0,h.FG)(r.artifact)}if(!e.body)throw Error("服务未返回数据。");let a=e.body.getReader(),o=new TextDecoder,l="",c="",d=-1/0;try{for(;;){let{done:e,value:n}=await a.read(),s=(l+=o.decode(n,{stream:!e})).split(/\r?\n/);if((l=e?"":s.pop()).length>131072)throw Error("生成数据过长，已停止接收。");for(let e of s){let n;if(e.startsWith("data:")){try{n=JSON.parse(e.slice(5))}catch{throw Error("生成数据格式有误，请重试。")}if(n?.requestId!==t)throw Error("生成任务已变化，请重试。");if(("done"===n.type||"error"===n.type)&&i(n.usage),"error"===n.type)throw b(n.message,"生成失败，请重试。");if("delta"===n.type&&"string"==typeof n.text){if((c+=n.text).length>98304)throw Error("生成结果过长，请精简需求。");performance.now()-d>=75&&(r(y(c)),d=performance.now())}if("done"===n.type)return(0,h.FG)(n.artifact)}}if(e)throw Error("生成连接中断，当前版本未改变。请重试。")}}finally{await a.cancel().catch(()=>{}),a.releaseLock()}}(t,e.requestId,r,n,i)}catch(e){if(s.aborted)throw Error("生成服务响应超时，请稍后重试。");if(e instanceof TypeError)throw Error("连接中断，请检查网络后重试。");throw e}}(t,s,G,({inputTokens:e,outputTokens:t})=>{u++,i={inputTokens:(i?.inputTokens??0)+e,outputTokens:(i?.outputTokens??0)+t}});else if(W&&o)n=(0,h.FG)((0,v.O_)(o,W,e));else{let{generateLocal:t}=await r.e(45).then(r.bind(r,4045)),s=t(e,o);n=(0,h.FG)(o?(0,v.Bo)(o,s):s)}G(null);let a=[["html",(0,j.Y)(n)?"index.html":"HTML"],["css",(0,j.Y)(n)?"App.css":"CSS"],["js",(0,j.Y)(n)?"App.tsx":"JS"]].filter(([e])=>n[e]!==o?.[e]&&!!(n[e]||o?.[e])).map(([,e])=>e);return p(t.repair?"收到修复结果":o?"对比版本代码":"生成应用代码",a.join(" \xb7 ")||"代码未变化"),p("检查代码结构与字段",n.fields.length+" 个字段"),n}let E=await x(m);for(let r=0;r<2;r++){s.throwIfAborted(),await eo();let a=n.current,o={id:N(),parent:a?.active??null,created:Date.now(),mode:T,engine:"cloud"===T?I.model||"AI":"本地规则",prompt:e,artifact:E},h={id:a?.id??N(),revised:a?.revised??0,updated:Date.now(),active:o.id,records:a?.records??[],versions:[...a?.versions??[],o]};try{await ei(h,!0,s,()=>{(0,j.Y)(E)&&p("编译 React 组件","Vite 模板 \xb7 TSX"),p("沙箱启动成功",h.records.length+" 条记录"),o.log={steps:[...c],elapsed:Math.round(performance.now()-l),...i&&u===d?{usage:i}:{},...W?{target:W}:{}}}),f("");return}catch(e){if(!(e instanceof w.ES)||r||"cloud"!==T||s.aborted)throw e;t.current?.freeze(!1),k("启动失败，正在修复代码"),p("预览启动失败",e.kind+(e.line?" \xb7 第 "+e.line+" 行":""),!0),E=await x({...m,requestId:N(),repair:{failed:E,errorKind:e.kind,line:e.line}})}}})},home:ed,remove:async function(e){if(!s.current&&!L)try{z||await async function(e){let t=await A(e);await t.store.delete(e.id),await t.done}(e),e.id===n.current?.id&&ed(),d(t=>t.filter(t=>t.id!==e.id))}catch(e){p(S(e))}},error:u,setError:p,prompt:m,setPrompt:f,stage:x,ready:O,saving:L,mode:T,setMode:P,service:I,memory:z,screen:q,setScreen:_,cancel:()=>s.current?.abort(),building:K,steps:H,draft:U,inspect:ee,inspectionMode:Z,selectionStyle:X,previewStyle:function(e){let r=n.current;if(W&&r&&!s.current)try{let n=(0,h.XZ)(r).artifact;t.current?.preview(e?(0,v.O_)(n,W,e).css:"")}catch{t.current?.preview("")}},applyStyle:function(e){let t=n.current;if(t&&W&&!s.current)try{let r=(0,v.O_)((0,h.XZ)(t).artifact,W,e);ee(!1),el(r,"编辑组件",e,W)}catch(e){p(S(e))}},inspecting:Y,target:W}}(),t=e.project,[n,x]=(0,i.useState)("projects"),[k,z]=(0,i.useState)(""),C=(0,i.useRef)(null),I=()=>C.current?.close(),M=e=>{x(e),z(""),C.current?.showModal()};return(0,i.useEffect)(()=>{e.error&&t&&window.matchMedia("(max-width: 740px)").matches&&e.setScreen("chat")},[e.error,t,e.setScreen]),(0,s.jsxs)("div",{className:t?"editor":"home",children:[(0,s.jsxs)("header",{className:"top",children:[(0,s.jsxs)("button",{className:"brand",onClick:e.home,disabled:!!e.stage||e.saving,"aria-label":"Mori 首页",children:[(0,s.jsx)("i",{className:"logo"}),"Mori"]}),t&&(0,s.jsx)("span",{className:"title",children:(0,h.XZ)(t).artifact.title}),(0,s.jsxs)("nav",{children:[t&&(0,s.jsxs)("button",{onClick:e.home,disabled:!!e.stage||e.saving,title:"新建项目","aria-label":"新建项目",children:[(0,s.jsx)(a.A,{size:17}),(0,s.jsx)("span",{children:"新建项目"})]}),(0,s.jsxs)("button",{className:"project-link",onClick:()=>M("projects"),"aria-label":"我的项目",children:[(0,s.jsx)(o.A,{size:17}),(0,s.jsx)("span",{children:"我的项目"})]}),(0,s.jsx)("button",{onClick:()=>M("help"),"aria-label":"使用指南",title:"使用指南",children:(0,s.jsx)(l.A,{size:20})})]})]}),!t&&(0,s.jsxs)("main",{className:"intro",children:[(0,s.jsxs)("h1",{children:["把想法变成",(0,s.jsxs)("span",{children:["应用",(0,s.jsx)("svg",{viewBox:"0 0 150 16","aria-hidden":"true",children:(0,s.jsx)("path",{fill:"#ff8748",d:"M2 13Q49 -2 129 5Q144 6 149 9Q138 9 124 10Q67 6 5 16Z"})})]})]}),(0,s.jsx)("p",{children:"用一句话生成应用，在预览里直接编辑组件和文字"}),(0,s.jsx)(Z,{studio:e}),(0,s.jsx)(H,{studio:e}),(0,s.jsx)($,{studio:e}),!e.stage&&(0,s.jsxs)("div",{className:"example-row",children:[(0,s.jsxs)("button",{className:"try-example",disabled:!e.ready,onClick:()=>e.openExample("trip"),children:[(0,s.jsx)(c.A,{size:16})," 体验 React 编辑 \xb7 旅伴分账 ",(0,s.jsx)(d.A,{size:14})]}),(0,s.jsxs)("button",{className:"try-example",disabled:!e.ready,onClick:()=>e.openExample(),children:[(0,s.jsx)(u.A,{size:16})," 体验 AI 生成示例 \xb7 羽毛球积分榜 ",(0,s.jsx)(d.A,{size:14})]})]}),e.memory&&(0,s.jsx)("p",{className:"memory",children:"浏览器存储不可用，刷新后将丢失记录。"})]}),(0,s.jsx)(eA,{studio:e,history:()=>M("history")}),(0,s.jsx)("dialog",{ref:C,onClick:e=>{e.target===C.current&&I()},"aria-labelledby":"panel-title",children:(0,s.jsxs)("div",{className:"modal-card",children:[(0,s.jsxs)("div",{className:"modal-head",children:[(0,s.jsx)("h2",{id:"panel-title",children:eN[n]}),(0,s.jsx)("button",{"aria-label":"关闭",onClick:I,children:(0,s.jsx)(p.A,{size:20})})]}),"help"===n&&(0,s.jsxs)("div",{className:"guide",children:[(0,s.jsx)("h3",{children:"从一句话开始"}),(0,s.jsx)("p",{children:"选择一个示例，或直接输入需求，按回车生成。用 Shift + 回车换行。"}),(0,s.jsx)("p",{children:"「旅伴分账」是可直接编辑的 React 模板。「羽毛球积分榜」保留旧版 AI 生成的两份快照。打开示例均不调用模型。"}),(0,s.jsx)("h3",{children:"选择生成方式"}),(0,s.jsxs)("p",{children:["本地规则支持旅行分账、记账、清单、习惯打卡和计时器。可继续修改标题、主色或增添筛选等功能。",e.service.enabled?"AI 新项目使用 Vite + React + TypeScript。需求与当前代码将发送给模型服务，旧项目沿用原格式。":"AI 模式需先在服务端配置模型和访问权限。"]}),(0,s.jsx)("h3",{children:"带着记录继续改"}),(0,s.jsx)("p",{children:"先在记账本添加两笔记录，再输入「增加总支出」。点击历史版本即可切换代码，已有记录会保留。"}),(0,s.jsx)("h3",{children:"点选修改与导出"}),(0,s.jsx)("p",{children:"点底部「编辑组件」，选择按钮等元素调整颜色、字号、粗细和圆角，也可在对话中描述修改。点「修改文字」后直接点击静态文案，回车保存，Esc 取消。动态数字与记录请在应用内修改。两种直接编辑都不消耗模型额度。"}),(0,s.jsx)("p",{children:"「代码」可浏览项目文件。「导出应用」下载不含记录的源码 ZIP。React 工程解压后执行 npm install 和 npm run dev。旧版或本地规则项目解压后直接打开 index.html。"}),(0,s.jsx)("h3",{children:"数据留在哪里？"}),(0,s.jsx)("p",{children:"项目与记录保存在当前浏览器。清除站点数据或结束隐私会话后将丢失。请使用演示数据，避免输入敏感信息。"})]}),"projects"===n&&(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)("p",{children:e.memory?"内存模式，刷新后将丢失记录。":"保存在当前浏览器，最近修改的项目排在前面。"}),(0,s.jsxs)("button",{disabled:!!e.stage||e.saving,className:"new",onClick:()=>{e.home(),I()},children:[(0,s.jsx)(a.A,{size:16}),"新建项目"]}),!e.list.length&&(0,s.jsxs)("div",{className:"empty",children:[(0,s.jsx)(c.A,{size:31}),"还没有项目，生成后会自动存到这里。"]}),e.list.map(t=>(0,s.jsxs)("div",{className:"item",children:[(0,s.jsxs)("button",{className:"item-main",disabled:!!e.stage,onClick:()=>{t.id!==e.project?.id&&e.open(t),I()},children:[(0,s.jsx)("b",{children:(0,h.XZ)(t).artifact.title}),(0,s.jsxs)("small",{children:[eS(t.updated)," \xb7 ",t.versions.length," 个版本 \xb7 ",t.records.length," 条记录"]})]}),k===t.id?(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)("button",{className:"danger",onClick:()=>{e.remove(t),z("")},disabled:!!e.stage||e.saving,children:"确认删除"}),(0,s.jsx)("button",{onClick:()=>z(""),children:"取消"})]}):(0,s.jsx)("button",{"aria-label":"删除项目",onClick:()=>z(t.id),children:(0,s.jsx)(m.A,{size:16})})]},t.id))]}),"history"===n&&t&&(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)("p",{children:"切换版本仅恢复代码，保留当前记录。"}),t.versions.map((r,n)=>(0,s.jsxs)("button",{className:"item",disabled:t.active===r.id||!!e.stage,onClick:()=>{e.open(t,r.id),I()},children:[(0,s.jsxs)("span",{className:"item-main",children:[(0,s.jsxs)("b",{children:["V",n+1," \xb7 ",r.artifact.title]}),(0,s.jsxs)("small",{children:[eS(r.created)," \xb7 ",r.prompt]})]}),t.active===r.id?(0,s.jsx)(f.A,{size:17}):(0,s.jsx)(d.A,{size:17})]},r.id)).reverse()]})]})})]})}},9392:(e,t,r)=>{"use strict";r.d(t,{C:()=>n,Y:()=>s});let n='<div id="root" data-mori-react="1"></div>';function s(e){return e.html.trim()===n}},9798:()=>{},9892:(e,t,r)=>{"use strict";r.d(t,{FG:()=>d,XZ:()=>l,l1:()=>c,uX:()=>o,yo:()=>i});var n=r(3124);let s=n.Ikc({key:n.YjP(),type:n.k5n(["string","number","boolean"]),unit:n.YjP()}).strict(),i=n.Ikc({title:n.YjP(),summary:n.YjP(),fields:n.YOg(s),html:n.YjP(),css:n.YjP(),js:n.YjP()}).strict(),a=n.Ikc({tag:n.YjP().regex(/^[a-z][a-z0-9-]{0,39}$/),selector:n.YjP().min(1).max(320).regex(/^[a-zA-Z0-9_#>:(). -]+$/)}).strict(),o=n.Ikc({inputTokens:n.aig().int().nonnegative(),outputTokens:n.aig().int().nonnegative()});function l(e){let t=e.versions.find(t=>t.id===e.active);if(!t)throw Error("当前版本不存在，请从项目列表选择其他版本。");return t}function c(e,t){return e.length===t.length&&e.every(e=>t.some(t=>t.key===e.key&&t.unit===e.unit&&t.type===e.type))}function d(e){let t=i.parse(e),{title:r,fields:n,summary:s,html:a}=t;if(!r.trim()||!a.trim()||r.length>100||s.length>600||new TextEncoder().encode(JSON.stringify(t)).length>32768)throw Error("页面为空或内容过长，请精简需求后重试。");let o=new Set;for(let e of n){if(!/^[a-zA-Z][a-zA-Z0-9_]{0,47}$/.test(e.key)||["id","prototype","constructor"].includes(e.key)||o.has(e.key)||e.unit.length>24)throw Error("生成的数据字段无效，请重新生成。");o.add(e.key)}return t}n.Ikc({requestId:n.YjP().min(1).max(80),prompt:n.YjP().trim().min(1).max(800),base:i.nullable(),target:a.optional(),repair:n.Ikc({failed:i,errorKind:n.YjP().max(60),line:n.aig().int().nonnegative().nullable()}).strict().optional()}).strict()}},e=>{e.O(0,[895,767,559,626,358],()=>e(e.s=1156)),_N_E=e.O()}]);