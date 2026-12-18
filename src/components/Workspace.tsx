import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import {
  Code2,
  Download,
  GitCompareArrows,
  Eye,
  History,
  Monitor,
  Smartphone,
  RefreshCw,
  Check,
  MessageSquare,
  Maximize,
  Minimize,
  RotateCcw,
  ChevronRight,
  SquareCode,
} from 'lucide-react'
import { activeVersion, type Version } from '@/core/contracts'
import type { Studio } from '@/browser/use-studio'
import dynamic from 'next/dynamic'
import { Progress, RunSummary } from './Progress'
import { Composer, ErrorNotice } from './Composer'
import { isReactArtifact } from '@/core/react-format'
import { FirstPreview } from './FirstPreview'
import { VisualTools, EditGuidance } from './VisualTools'

const Compare = dynamic(() => import('./Compare'), {
  loading: () => <p className="empty">正在对比版本…</p>,
})

const Code = dynamic(() => import('./CodeExplorer'), {
  loading: () => <p className="empty">正在读取项目文件…</p>,
})

function suggestion(v: Version) {
  const a = v.artifact
  if (a.html.includes('data-kind="split"'))
    return a.html.includes('data-settle="1"') ? '把主题色改成蓝色' : '显示结算建议，列出谁该转给谁'
  if (v.mode === 'cloud') return '把应用改为深色模式，保留原有功能'
  if (a.html.includes('data-local="ledger') && !a.html.includes('id="total"'))
    return '增加总支出和分类筛选'
  if (a.html.includes('data-local="timer') && !a.html.includes(' 15"')) return '把计时改成 15 分钟'
  if (/data-local="(travel|todo|habit)/.test(a.html) && !a.html.includes('id="filter"'))
    return '增加未完成筛选'
  return a.css.includes('dark;') ? '切换到浅色模式' : '把主色改成蓝色，切换到深色模式'
}
export function Workspace({ studio: s, history }: { studio: Studio; history: () => void }) {
  const p = s.project
  const v = p && activeVersion(p)
  const [exporting, setExporting] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const compare = s.screen === 'compare'
  async function download() {
    if (!v || exporting) return
    setExporting(true)
    try {
      const { downloadApp } = await import('@/browser/export-app')
      downloadApp(v.artifact)
      setDownloaded(true)
      window.setTimeout(() => setDownloaded(false), 2200)
    } catch {
      s.setError('导出失败，请重试。')
    } finally {
      setExporting(false)
    }
  }
  const [phone, setPhone] = useState(false)
  const [zoom, setZoom] = useState(false)
  function editInChat() {
    setZoom(false)
    if (window.matchMedia('(max-width:740px)').matches) s.setScreen('chat')
    requestAnimationFrame(() =>
      document.querySelector<HTMLTextAreaElement>('.bottom-chat textarea')?.focus(),
    )
  }
  const log = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [v?.id, s.screen, !!s.prompt, !!s.stage])
  useEffect(() => {
    setPhone(false)
    setZoom(false)
  }, [p?.id])
  useEffect(() => {
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !s.inspecting && !s.target) setZoom(false)
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [s.inspecting, s.target])
  const code = s.screen === 'code'
  const canCompare = p && p.versions.length > 1
  const tabsCompare = canCompare && (
    <button
      className={compare ? 'selected' : ''}
      onClick={() => {
        s.inspect(false)
        s.setScreen('compare')
      }}
    >
      <GitCompareArrows size={15} />
      对比
    </button>
  )
  const sample = s.target
    ? '背景改成蓝色，白字，圆角 16px'
    : v && s.mode === 'local' && v.mode === 'cloud'
      ? ''
      : v
        ? suggestion(v)
        : ''

  return (
    <main
      className={'workspace ' + (zoom ? 'zoom ' : '') + 'view-' + s.screen}
      hidden={!p && !s.pending}
    >
      <div className="mobile-tabs">
        <button
          className={s.screen === 'chat' ? 'selected' : ''}
          onClick={() => {
            if (s.inspecting) s.inspect(false)
            s.setScreen('chat')
          }}
        >
          <MessageSquare size={15} />
          对话
        </button>
        <button
          className={s.screen === 'preview' ? 'selected' : ''}
          onClick={() => s.setScreen('preview')}
        >
          <Eye size={15} />
          预览
        </button>
        <button
          disabled={!v}
          className={code ? 'selected' : ''}
          onClick={() => {
            s.inspect(false)
            s.setScreen('code')
          }}
        >
          <Code2 size={15} />
          代码
        </button>
        {tabsCompare}
      </div>
      {(p || s.pending) && (
        <aside className="conversation">
          <div className="chat-heading">
            <b>项目对话</b>
            <button disabled={!p} onClick={history}>
              <History size={15} />
              版本历史
            </button>
          </div>
          <div className="thread" ref={log}>
            {p?.versions.map((item, i) => {
              const selected = item.id === p.active
              const parent = p.versions.findIndex((v) => v.id === item.parent)
              return (
                <div key={item.id} className="exchange">
                  {parent >= 0 && parent !== i - 1 && (
                    <small className="branch">从 V{parent + 1} 继续修改</small>
                  )}
                  <div className="bubble">{item.prompt}</div>
                  <div className="bot">
                    <i className="logo" />
                    Mori <span>{item.engine}</span>
                  </div>
                  <p>{item.artifact.summary}</p>
                  {item.log && <RunSummary log={item.log} />}
                  <button
                    className={'version ' + (selected ? 'now' : '')}
                    title={selected ? '当前版本' : '切换到此版本，保留当前数据'}
                    disabled={!!s.stage || selected}
                    onClick={() => s.open(p, item.id)}
                  >
                    <SquareCode size={19} />
                    <span>
                      V{i + 1} · {item.artifact.title}
                    </span>
                    {selected ? <small>当前版本</small> : <RotateCcw size={15} />}
                  </button>
                </div>
              )
            })}
            {s.pending && (
              <div className="exchange">
                <div className="bubble">{s.pending.prompt}</div>
                <div className="bot">
                  <i className="logo" /> Mori
                  <span>{s.pending.mode === 'cloud' ? s.service.model || 'AI' : '本地规则'}</span>
                </div>
                {s.building ? <Progress studio={s} /> : <p>需求已保留，可修改后重新生成。</p>}
              </div>
            )}
          </div>
          <div className="bottom-chat">
            {!s.pending && <Progress studio={s} />}
            <ErrorNotice studio={s} />
            {!s.prompt && !s.stage && sample && (
              <button className="suggest" onClick={() => s.setPrompt(sample)}>
                {sample}
                <ChevronRight size={14} />
              </button>
            )}
            <Composer studio={s} small />
          </div>
        </aside>
      )}
      <section className="pane">
        <div className="bar">
          <div className="view-tabs">
            <button
              className={!code && !compare ? 'selected' : ''}
              onClick={() => s.setScreen('preview')}
            >
              <Eye size={16} />
              预览
            </button>
            <button
              disabled={!v}
              className={code ? 'selected' : ''}
              onClick={() => {
                s.inspect(false)
                s.setScreen('code')
              }}
            >
              <Code2 size={16} />
              代码
            </button>
            {tabsCompare}
          </div>
          <div className="tools">
            {v && !code && !compare && (
              <>
                <button
                  className={!phone ? 'lit' : ''}
                  title="桌面视图"
                  aria-label="桌面视图"
                  onClick={() => setPhone(false)}
                >
                  <Monitor size={17} />
                </button>
                <button
                  className={phone ? 'lit' : ''}
                  title="手机视图"
                  aria-label="手机视图"
                  onClick={() => setPhone(true)}
                >
                  <Smartphone size={17} />
                </button>
                <i />
                <button
                  title="刷新预览"
                  aria-label="刷新预览"
                  disabled={!!s.stage}
                  onClick={() => p && s.open(p)}
                >
                  <RefreshCw size={16} />
                </button>
              </>
            )}
            <button
              className="export"
              onClick={download}
              disabled={!v || exporting}
              aria-label="导出应用"
              title={
                v && isReactArtifact(v.artifact)
                  ? '导出 Vite + React 工程，解压后执行 npm install 和 npm run dev'
                  : '下载可独立运行的 ZIP，不包含业务记录'
              }
            >
              {downloaded ? <Check size={16} /> : <Download size={16} />}
              <span>{downloaded ? '已生成 ZIP' : exporting ? '打包中' : '导出应用'}</span>
            </button>
            <button
              title={zoom ? '退出全屏' : '全屏预览'}
              aria-label={zoom ? '退出全屏' : '全屏预览'}
              onClick={() => setZoom(!zoom)}
            >
              {zoom ? <Minimize size={16} /> : <Maximize size={16} />}
            </button>
          </div>
        </div>
        <div className={'canvas ' + (phone ? 'phone ' : '') + (code || compare ? 'invisible' : '')}>
          <div className="viewport" ref={s.host} />
          {s.pending && !p && <FirstPreview studio={s} />}
          {v && !code && !compare && <VisualTools key={v.id} studio={s} editInChat={editInChat} />}
        </div>
        {compare && canCompare && v && <Compare key={v.id} project={p} version={v} />}
        {code && v && <Code key={p?.id} artifact={v.artifact} />}
        {p &&
          (s.inspecting ? (
            <EditGuidance studio={s} />
          ) : (
            <div className="status">
              <span>
                <i />
                {s.memory ? '内存模式 · 刷新后丢失' : s.saving ? '正在保存' : '已保存到本机'}
              </span>
              <span>
                {isReactArtifact(v!.artifact) && 'React · '}V{p.versions.indexOf(v!) + 1} ·{' '}
                {p.records.length} 条记录
              </span>
            </div>
          ))}
      </section>
    </main>
  )
}
