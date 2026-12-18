import type { Artifact, ElementTarget, Row } from '@/core/contracts'
import { isElementTarget } from '@/core/target-edit'
import { isReactArtifact } from '@/core/react-format'
import { z } from 'zod'
import { editInlineText } from './inline-edit'
import { compileReact, RuntimeLoadError } from './compile-react'
import { changeRecords } from './records'

const messages = {
  syntax: '预览脚本存在语法错误。',
  runtime: '预览运行出错，请重试或恢复其他版本。',
  empty: '预览没有可显示的内容。',
  timeout: '预览启动超时，请重试。',
}

export class SandboxError extends Error {
  constructor(
    readonly kind: keyof typeof messages,
    readonly line: number | null = null,
  ) {
    super(messages[kind])
    this.name = 'SandboxError'
  }
}

const swatch = z.string().regex(/^(?:#[\da-f]{6}|transparent)$/i)
const selectionStyle = z.object({
  color: swatch,
  background: swatch,
  size: z.number().int().min(1).max(2048),
  radius: z.number().int().min(0).max(1000000),
  bold: z.boolean(),
  bottomHalf: z.boolean().optional(),
})
export type SelectionStyle = z.infer<typeof selectionStyle>
type EditMode = 'component' | 'text'
export type Sandbox = {
  activate: () => void
  freeze: (value: boolean) => void
  inspect: (enabled: boolean, mode?: EditMode) => void
  preview: (css: string) => void
  destroy: () => void
}

// Only the nonce goes into srcdoc. The artifact and rows travel through a private port.
export function loader(
  nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))),
) {
  return String.raw`<!doctype html><html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:">
<meta name="referrer" content="no-referrer">
<style>body{margin:0}*,*::before,*::after{box-sizing:border-box}</style>
<body>
<script nonce="${nonce}">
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
</script></body></html>`
}

export async function createSandbox(
  container: HTMLElement,
  artifact: Artifact,
  records: Row[],
  onSave: (records: Row[]) => Promise<void>,
  onError: (message: string) => void,
  onSelect?: (target: ElementTarget | null, style?: SelectionStyle) => void,
  onText?: (next: Artifact | null, error?: string) => void,
): Promise<Sandbox> {
  const react = isReactArtifact(artifact)
  const locations = new Set<string>()
  let source = artifact.js
  if (react) {
    try {
      source = await compileReact(artifact.js, locations)
    } catch (error) {
      if (error instanceof RuntimeLoadError || error instanceof SandboxError) throw error
      const line = (error as { loc?: { line?: number } })?.loc?.line
      throw new SandboxError('syntax', line || null)
    }
  }
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.title = artifact.title
    frame.sandbox.add('allow-scripts')
    frame.referrerPolicy = 'no-referrer'
    frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden'
    frame.inert = true
    const { port1: port, port2 } = new MessageChannel()
    const observer = new ResizeObserver(() => {
      const width = container.clientWidth
      frame.style.width = width ? width + 'px' : '100%'
      if (width) port.postMessage({ type: 'resize', width })
    })
    let phase: 'starting' | 'ready' | 'active' | 'destroyed' = 'starting'
    let frozen = false
    let inspection: EditMode | false = false
    let editSession = 0
    let writes = Promise.resolve()
    const timeout = window.setTimeout(() => fail(new SandboxError('timeout')), 3000)

    function destroy() {
      phase = 'destroyed'
      window.clearTimeout(timeout)
      observer.disconnect()
      port.close()
      frame.remove()
    }
    function fail(error: SandboxError) {
      if (phase === 'starting') {
        destroy()
        reject(error)
      } else if (phase !== 'destroyed') onError(error.message)
    }
    function freeze(value: boolean) {
      frozen = value
      frame.inert = value || phase !== 'active'
      frame.style.pointerEvents = value ? 'none' : ''
    }
    function activate() {
      if (phase !== 'ready') return
      phase = 'active'
      frame.style.visibility = 'visible'
      freeze(frozen)
    }
    function writable() {
      return phase === 'active' && !frozen && frame.parentNode === container
    }
    function inspect(enabled: boolean, mode: EditMode = 'component') {
      if (phase === 'destroyed') return
      editSession++
      inspection = enabled && mode
      port.postMessage({ type: 'inspect', enabled, mode })
      if (enabled && writable()) frame.focus({ preventScroll: true })
    }
    function preview(css: string) {
      if (writable() && inspection === 'component') port.postMessage({ type: 'preview', css })
    }
    async function finishText(data: { result: string }) {
      const session = editSession
      inspection = false
      if (data.result === 'cancel') return onText?.(null)
      if (data.result !== 'save')
        return onText?.(null, '请选择静态文字。由数据生成的内容请在应用里修改。')
      try {
        const next = await editInlineText(artifact, data, locations)
        if (session === editSession && writable()) onText?.(next)
      } catch (e) {
        if (session === editSession && writable())
          onText?.(null, e instanceof Error ? e.message : '无法修改这段文字。')
      }
    }
    function refuse(request: number) {
      port.postMessage({ request, error: '预览尚未就绪或正在切换版本。' })
    }
    async function save(request: number, change: unknown) {
      if (!writable()) return refuse(request)
      try {
        const next = changeRecords(artifact.fields, records, change)
        await onSave(next)
        records = next
        port.postMessage({ request, records })
      } catch (error) {
        if (phase === 'destroyed') return
        port.postMessage({ request, error: '未保存，请重试。' })
        onError(error instanceof Error ? error.message : '记录保存失败，请重试。')
      }
    }

    port.onmessage = ({ data }) => {
      if (!data || phase === 'destroyed') return
      if (data.type === 'error') {
        const kind = data.kind === 'syntax' || data.kind === 'empty' ? data.kind : 'runtime'
        fail(new SandboxError(kind, Number.isSafeInteger(data.line) && data.line > 0 ? data.line : null))
      } else if (data.type === 'ready' && phase === 'starting') {
        phase = 'ready'
        window.clearTimeout(timeout)
        resolve({ activate, freeze, destroy, inspect, preview })
      } else if (data.type === 'text' && inspection === 'text' && writable()) {
        void finishText(data)
      } else if (data.type === 'selection' && inspection === 'component' && writable()) {
        const target = isElementTarget(data.target) ? data.target : null
        inspection = target ? 'component' : false
        const style = selectionStyle.safeParse(data.style)
        onSelect?.(target && { selector: target.selector, tag: target.tag }, style.data)
      } else if (data.type === 'write' && Number.isSafeInteger(data.request)) {
        if (!writable()) return refuse(data.request)
        // Validate against the last committed snapshot, including earlier writes in this queue.
        writes = writes.then(() => save(data.request, data.change))
      }
    }
    frame.onload = () => {
      frame.onload = () => fail(new SandboxError('runtime'))
      frame.contentWindow?.postMessage(null, '*', [port2])
      const { html, css } = artifact
      port.postMessage({
        type: 'init',
        html,
        css,
        js: source,
        records,
        width: container.clientWidth,
        react,
        editable: !!onText,
      })
    }
    frame.srcdoc = loader()
    observer.observe(container)
    container.append(frame)
  })
}
