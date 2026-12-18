import { useState, useRef, useEffect } from 'react'
import {
  activeVersion,
  compatible,
  validateArtifact,
  type GenerateRequest,
  type Project,
  type Mode,
  type Version,
  type Row,
  type TokenUsage,
} from '@/core/contracts'
import { cloud, type Draft } from './stream'
import { carryEdits, editTarget } from '@/core/target-edit'
import type { ElementTarget, RunStep, Artifact } from '@/core/contracts'
import { isReactArtifact } from '@/core/react-format'
import { createSandbox, SandboxError, type Sandbox, type SelectionStyle } from './sandbox'
import { projects, removeProject, saveProject } from './projects'
import { readPending, storePending, type PendingProject } from './pending-project'

type Service = { enabled: boolean; model: string | null; reason?: string }
const localName = '本地规则'
const errText = (e: unknown) =>
  e instanceof DOMException
    ? '浏览器存储不可用或空间不足，请检查站点权限。'
    : e instanceof Error
      ? e.message
      : '操作失败，请重试。'
const id = () => crypto.randomUUID()
function remember(project: string | null) {
  history.replaceState(null, '', project ? '#' + project : location.pathname)
}
export function useStudio() {
  const host = useRef<HTMLDivElement>(null)
  const active = useRef<Sandbox | null>(null)
  const current = useRef<Project | null>(null)
  const job = useRef<AbortController | null>(null)
  const writing = useRef<Promise<void>>(Promise.resolve())
  const [project, setProject] = useState<Project | null>(null)
  const [pending, setPending] = useState<PendingProject | null>(null)
  const [list, setList] = useState<Project[]>([])
  const [error, setError] = useState('')
  const [prompt, setPrompt] = useState('')
  const [stage, setStage] = useState('')
  const [memory, setMemory] = useState(false)
  const [service, setService] = useState<Service>({ enabled: false, model: null })
  const [mode, setMode] = useState<Mode>('local')
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [screen, setScreen] = useState<'preview' | 'code' | 'chat' | 'compare'>('preview')

  const [inspecting, setInspecting] = useState(false)
  const [inspectionMode, setInspectionMode] = useState<'component' | 'text'>('component')
  const [selectionStyle, setSelectionStyle] = useState<SelectionStyle | null>(null)
  const [target, setTarget] = useState<ElementTarget | null>(null)
  const [steps, setSteps] = useState<RunStep[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [building, setBuilding] = useState(false)

  function inspect(enabled: boolean, styleMode: 'component' | 'text' = 'component') {
    active.current?.preview('')
    active.current?.inspect(enabled, styleMode)
    if (enabled) setError('')
    setInspectionMode(styleMode)
    setSelectionStyle(null)
    setInspecting(enabled)
    setTarget(null)
    if (enabled) setScreen('preview')
  }
  function chooseTarget(picked: ElementTarget | null, style?: SelectionStyle) {
    if (job.current) return
    setSelectionStyle(picked ? (style ?? null) : null)
    setTarget(picked)
    setInspecting(false)
    if (picked) {
      setError('')
      setScreen('preview')
    }
  }
  useEffect(() => {
    if (!inspecting && !target) return
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape') inspect(false)
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [inspecting, target])

  function select(value: Project | null) {
    if (pending) {
      setPending(null)
      storePending(null)
    }
    current.current = value
    setProject(value)
    remember(value?.id ?? null)
    if (value) setList((prev) => [value, ...prev.filter((p) => p.id !== value.id)])
  }
  async function commit(next: Project) {
    const saved = memory
      ? { ...next, updated: Date.now(), revised: next.revised + 1 }
      : await saveProject(next)
    select(saved)
  }
  function saveRecords(records: Row[]) {
    if (!current.current) return Promise.reject(new Error('请重新打开项目。'))
    setSaving(true)
    const task = commit({ ...current.current, records }).finally(() => setSaving(false))
    writing.current = task.catch(() => {})
    return task
  }
  async function swap(next: Project, save: boolean, signal: AbortSignal, onReady?: () => void) {
    const version = activeVersion(next)
    if (
      next.records.length &&
      current.current?.id === next.id &&
      !compatible(activeVersion(current.current).artifact.fields, version.artifact.fields)
    ) {
      throw new Error('这个版本的数据字段不兼容。已保留当前应用和记录，请新建项目。')
    }
    setStage('正在启动预览')
    const candidate = await createSandbox(
      host.current!,
      version.artifact,
      next.records,
      saveRecords,
      setError,
      chooseTarget,
      (edited, reason) => {
        if (job.current || current.current?.active !== version.id) return
        inspect(false)
        if (reason) setError(reason)
        else if (edited) void saveVisual(edited, '修改文字', '直接修改预览文字')
      },
    )
    try {
      signal.throwIfAborted()
      onReady?.()
      setStage('正在保存')
      if (save) await commit(next)
      else select(next)
      active.current?.destroy()
      setTarget(null)
      setSelectionStyle(null)
      setInspecting(false)
      active.current = candidate
      candidate.activate()
      setScreen('preview')
      setError('')
    } catch (e) {
      candidate.destroy()
      throw e
    }
  }
  async function task(body: (signal: AbortSignal) => Promise<void>) {
    if (job.current) return
    const controller = new AbortController()
    job.current = controller
    setSteps([])
    setDraft(null)
    setError('')
    try {
      await body(controller.signal)
    } catch (e) {
      if (!controller.signal.aborted) setError(errText(e))
    } finally {
      if (job.current === controller) {
        active.current?.freeze(false)
        job.current = null
        setStage('')
        setBuilding(false)
        setDraft(null)
      }
    }
  }
  async function freeze() {
    active.current?.freeze(true)
    await writing.current
  }
  // Visual changes are local revisions. Data writes and preview checks use the same
  // transaction boundary as AI generations, without submitting the chat draft.
  function saveVisual(artifact: Artifact, action: string, description: string, picked?: ElementTarget) {
    const previous = current.current?.active
    return task(async (signal) => {
      const started = performance.now()
      setStage('正在应用修改')
      await freeze()
      signal.throwIfAborted()
      const p = current.current
      if (!p || p.active !== previous) throw new Error('当前版本已变化，请重新点选。')
      const version: Version = {
        parent: p.active,
        created: Date.now(),
        id: id(),
        mode: activeVersion(p).mode,
        engine: '可视化编辑',
        prompt: description,
        artifact: validateArtifact(artifact),
      }
      const file = isReactArtifact(artifact)
        ? (await import('@/core/react-modules'))
            .changedSources(activeVersion(p).artifact, artifact)
            .join(' · ')
        : action === '修改文字'
          ? 'app.html'
          : 'app.css'
      await swap({ ...p, active: version.id, versions: [...p.versions, version] }, true, signal, () => {
        version.log = {
          elapsed: Math.round(performance.now() - started),
          target: picked,
          steps: [
            { label: action, detail: file },
            { label: '沙箱启动成功', detail: p.records.length + ' 条记录' },
          ],
        }
      })
    })
  }
  function previewStyle(input: string) {
    const p = current.current
    if (!target || !p || job.current) return
    try {
      const base = activeVersion(p).artifact
      active.current?.preview(input ? editTarget(base, target, input).css : '')
    } catch {
      active.current?.preview('')
    }
  }
  function applyStyle(input: string) {
    const p = current.current
    if (!p || !target || job.current) return
    try {
      const next = editTarget(activeVersion(p).artifact, target, input)
      inspect(false)
      void saveVisual(next, '编辑组件', input, target)
    } catch (e) {
      setError(errText(e))
    }
  }
  function generate() {
    const text = prompt.trim()
    if (!text || !ready || inspecting) return
    active.current?.preview('')
    return task(async (signal) => {
      const start = current.current
      const base = start ? activeVersion(start).artifact : null
      if (mode === 'cloud' && !service.enabled) throw new Error(service.reason || '当前模型服务未启用。')
      const projectId = start?.id ?? pending?.id ?? id()
      if (!start) {
        const draft = { id: projectId, mode, prompt: text }
        remember(projectId)
        storePending(draft)
        setPending(draft)
        setScreen(window.matchMedia('(max-width:740px)').matches ? 'chat' : 'preview')
      }
      setBuilding(true)
      const started = performance.now()
      const log: RunStep[] = []
      let usage: TokenUsage | undefined
      let calls = 0
      let reported = 0
      const note = (label: string, detail?: string, failed?: boolean) => {
        log.push({ label, detail, failed })
        setSteps([...log])
      }
      note(
        start ? '读取当前版本' : '接收需求',
        start ? 'V' + (start.versions.findIndex((v) => v.id === start.active) + 1) : text.length + ' 字',
      )
      if (target) note('定位选中元素', target.tag)
      const request: GenerateRequest = {
        requestId: id(),
        prompt: text,
        base,
        ...(target ? { target } : {}),
      }
      async function build(input: GenerateRequest) {
        setStage(input.repair ? '正在修复代码' : mode === 'cloud' ? '模型正在生成' : '正在构建应用')
        setDraft(null)
        let result: Artifact
        if (mode === 'cloud') {
          calls++
          result = await cloud(input, signal, setDraft, ({ inputTokens, outputTokens }) => {
            reported++
            usage = {
              inputTokens: (usage?.inputTokens ?? 0) + inputTokens,
              outputTokens: (usage?.outputTokens ?? 0) + outputTokens,
            }
          })
        } else if (target && base) {
          result = validateArtifact(editTarget(base, target, text))
        } else {
          const { generateLocal } = await import('@/core/local')
          const local = generateLocal(text, base)
          result = validateArtifact(base ? carryEdits(base, local) : local)
        }
        setDraft(null)
        const files = isReactArtifact(result)
          ? (await import('@/core/react-modules')).changedSources(base, result)
          : (['html', 'css', 'js'] as const)
              .filter((key) => result[key] !== base?.[key] && !!(result[key] || base?.[key]))
              .map((key) => key.toUpperCase())
        note(
          input.repair ? '收到修复结果' : base ? '对比版本代码' : '生成应用代码',
          files.length > 2 ? files.length + ' 个文件' : files.join(' · ') || '代码未变化',
        )
        note('检查代码结构与字段', result.fields.length + ' 个字段')
        return result
      }
      let artifact = await build(request)
      for (let attempt = 0; attempt < 2; attempt++) {
        signal.throwIfAborted()
        await freeze()
        const p = current.current
        const version: Version = {
          id: id(),
          parent: p?.active ?? null,
          created: Date.now(),
          mode,
          engine: mode === 'cloud' ? service.model || 'AI' : localName,
          prompt: text,
          artifact,
        }
        const next: Project = {
          id: projectId,
          revised: p?.revised ?? 0,
          updated: Date.now(),
          active: version.id,
          records: p?.records ?? [],
          versions: [...(p?.versions ?? []), version],
        }
        try {
          await swap(next, true, signal, () => {
            if (isReactArtifact(artifact)) note('编译 React 组件', 'Vite 模板 · TSX')
            note('沙箱启动成功', next.records.length + ' 条记录')
            version.log = {
              steps: [...log],
              elapsed: Math.round(performance.now() - started),
              ...(usage && reported === calls ? { usage } : {}),
              ...(target ? { target } : {}),
            }
          })
          setPending(null)
          storePending(null)
          setPrompt('')
          return
        } catch (e) {
          if (!(e instanceof SandboxError) || attempt || mode !== 'cloud' || signal.aborted) throw e
          active.current?.freeze(false)
          setStage('启动失败，正在修复代码')
          note('预览启动失败', e.kind + (e.line ? ' · 第 ' + e.line + ' 行' : ''), true)
          artifact = await build({
            ...request,
            requestId: id(),
            repair: { failed: artifact, errorKind: e.kind, line: e.line },
          })
        }
      }
    })
  }
  function open(p: Project, versionId?: string, allowCloud = service.enabled) {
    return task(async (signal) => {
      setStage('正在读取项目')
      await freeze()
      const changed = current.current?.id !== p.id
      const latest = current.current?.id === p.id ? current.current : p
      const next = versionId ? { ...latest, active: versionId } : latest
      await swap(next, !!versionId, signal)
      if (changed || versionId) setPrompt('')
      setMode(allowCloud ? activeVersion(next).mode : 'local')
    })
  }
  function openExample(kind: 'trip' | 'score' | 'focus') {
    if (!ready || current.current) return
    return task(async (signal) => {
      setStage('正在打开示例')
      const sample =
        kind === 'trip'
          ? (await import('@/core/trip-example')).tripExample()
          : (await import('@/core/showcase')).showcase(kind)
      await swap(sample, true, signal)
      setMode(service.enabled ? 'cloud' : 'local')
      setPrompt('')
    })
  }
  // Consume the public example link once. Subsequent refreshes restore the local copy by ID.
  useEffect(() => {
    if (!ready || location.hash) return
    const example = new URLSearchParams(location.search).get('example')
    if (example === 'focus' || example === 'trip') {
      history.replaceState(null, '', location.pathname)
      void openExample(example)
    }
  }, [ready])

  function home() {
    if (job.current || saving) return
    active.current?.destroy()
    active.current = null
    inspect(false)
    select(null)
    setPrompt('')
    setError('')
    setScreen('preview')
    setMode(service.enabled ? 'cloud' : 'local')
  }
  async function remove(p: Project) {
    if (job.current || saving) return
    try {
      if (!memory) await removeProject(p)
      if (p.id === current.current?.id) home()
      setList((items) => items.filter((item) => item.id !== p.id))
    } catch (e) {
      setError(errText(e))
    }
  }

  useEffect(() => {
    let closed = false
    const available = process.env.NEXT_PUBLIC_MORI_BASE_PATH
      ? Promise.resolve({ enabled: false, model: null, reason: '静态体验版仅支持本地规则。' })
      : fetch('/api/generate', { cache: 'no-store' })
          .then((r) => r.json())
          .catch(() => ({ enabled: false, model: null, reason: '生成服务暂时不可用。' }))
    const saved = projects().catch(() => null)
    Promise.all([saved, available]).then(([items, config]) => {
      if (closed) return
      setMemory(!items)
      setList(items || [])
      setService(config)
      setMode(config.enabled ? 'cloud' : 'local')
      setReady(true)
      const initial = items?.find((p) => p.id === location.hash.slice(1))
      if (initial) void open(initial, undefined, config.enabled)
      else {
        const draft = readPending(location.hash.slice(1))
        if (draft) {
          setPending(draft)
          setPrompt(draft.prompt)
          setMode(draft.mode)
          setScreen('chat')
          setError('上次生成已中断，需求已保留。确认后可重新生成。')
        }
      }
    })
    return () => {
      closed = true
      job.current?.abort()
      active.current?.destroy()
    }
  }, [])
  return {
    project,
    pending,
    list,
    host,
    open,
    openExample,
    generate,
    home,
    remove,
    error,
    setError,
    prompt,
    setPrompt,
    stage,
    ready,
    saving,
    mode,
    setMode,
    service,
    memory,
    screen,
    setScreen,
    cancel: () => job.current?.abort(),
    building,
    steps,
    draft,
    inspect,
    inspectionMode,
    selectionStyle,
    previewStyle,
    applyStyle,
    inspecting,
    target,
  }
}
export type Studio = ReturnType<typeof useStudio>
