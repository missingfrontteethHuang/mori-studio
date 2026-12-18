import type { Artifact, ElementTarget, Row } from '@/core/contracts'
import { isElementTarget } from '@/core/target-edit'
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

export type Sandbox = {
  activate: () => void
  freeze: (value: boolean) => void
  inspect: (enabled: boolean) => void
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
    const highlight = document.createElement("style")
    let inspecting = false
    function targetAt(element) {
      if (!(element instanceof Element)) return null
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
      highlight.textContent = (inspecting ? "*{cursor:crosshair!important}" : "") +
        (target ? target.selector + "{outline:2px solid #6a50ed!important;outline-offset:2px!important;box-shadow:0 0 0 4px #775cf02b!important}" : "")
      if (!highlight.isConnected) document.head.append(highlight)
    }
    function select(target) {
      inspecting = false
      paint(target)
      port.postMessage({type:"selection", target})
    }
    addEventListener("pointerover", e => { if (inspecting) paint(targetAt(e.target)) }, true)
    addEventListener("pointerout", e => { if (inspecting && !e.relatedTarget) paint(null) }, true)
    addEventListener("keydown", e => {
      if (e.key !== "Escape" || (!inspecting && !highlight.isConnected)) return
      e.stopImmediatePropagation()
      e.preventDefault()
      select(null)
    }, true)
    for (const type of ["pointerdown","pointerup","mousedown","mouseup","click"]) {
      addEventListener(type, e => {
        if (!inspecting) return
        e.preventDefault()
        e.stopImmediatePropagation()
        const target = targetAt(e.target)
        if (type === "click" || type === "pointerup" && e.target.matches?.(":disabled")) select(target)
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
        inspecting = data.enabled
        paint(null)
        return
      }
      if (data.type === "init") {
        rows = data.records
        const template = document.createElement("template")
        template.innerHTML = data.html
        clean(template.content)
        // Never include IDs derived from live records in a selection.
        for (const el of template.content.querySelectorAll("[id]")) {
          if (/^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/.test(el.id)) staticIds.set(el, el.id)
        }
        document.body.append(template.content)
        const style = document.createElement("style")
        style.textContent = data.css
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

export function createSandbox(
  container: HTMLElement,
  artifact: Artifact,
  records: Row[],
  onSave: (records: Row[]) => Promise<void>,
  onError: (message: string) => void,
  onSelect?: (target: ElementTarget | null) => void,
): Promise<Sandbox> {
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
    let inspection = false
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
    function inspect(enabled: boolean) {
      if (phase === 'destroyed') return
      inspection = enabled
      port.postMessage({ type: 'inspect', enabled })
      if (enabled && writable()) frame.focus({ preventScroll: true })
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
        resolve({ activate, freeze, destroy, inspect })
      } else if (data.type === 'selection' && inspection && writable()) {
        const target = isElementTarget(data.target) ? data.target : null
        inspection = !!target
        onSelect?.(target && { selector: target.selector, tag: target.tag })
      } else if (data.type === 'write' && Number.isSafeInteger(data.request)) {
        if (!writable()) return refuse(data.request)
        // Validate against the last committed snapshot, including earlier writes in this queue.
        writes = writes.then(() => save(data.request, data.change))
      }
    }
    frame.onload = () => {
      frame.onload = () => fail(new SandboxError('runtime'))
      frame.contentWindow?.postMessage(null, '*', [port2])
      const { html, css, js } = artifact
      port.postMessage({ type: 'init', html, css, js, records, width: container.clientWidth })
    }
    frame.srcdoc = loader()
    observer.observe(container)
    container.append(frame)
  })
}
