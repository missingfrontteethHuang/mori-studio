'use client'
import { useState, useRef, useEffect } from 'react'
import {
  CircleHelp,
  FolderOpen,
  Plus,
  X,
  Trash2,
  ArrowUpRight,
  Check,
  Layers,
  CirclePlay,
} from 'lucide-react'
import { activeVersion } from '@/core/contracts'
import { useStudio } from '@/browser/use-studio'
import { Composer, ErrorNotice } from '@/components/Composer'
import { Workspace } from '@/components/Workspace'

const date = (time: number) =>
  new Date(time).toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
const panels = { help: '使用指南', projects: '我的项目', history: '版本历史' }
type Panel = keyof typeof panels
export default function Page() {
  const s = useStudio()
  const p = s.project
  const editing = !!(p || s.pending)
  const [panel, setPanel] = useState<Panel>('projects')
  const [removing, setRemoving] = useState('')
  const modal = useRef<HTMLDialogElement>(null)
  const close = () => modal.current?.close()
  const show = (name: Panel) => {
    setPanel(name)
    setRemoving('')
    modal.current?.showModal()
  }
  useEffect(() => {
    if (s.error && editing && window.matchMedia('(max-width: 740px)').matches) s.setScreen('chat')
  }, [s.error, editing, s.setScreen])
  return (
    <div className={editing ? 'editor' : 'home'}>
      <header className="top">
        <button
          className="brand"
          onClick={s.home}
          disabled={!!s.stage || s.saving}
          aria-label="Mori 首页"
        >
          <i className="logo" />
          Mori
        </button>
        {editing && <span className="title">{p ? activeVersion(p).artifact.title : '新项目'}</span>}
        <nav>
          {editing && (
            <button
              onClick={s.home}
              disabled={!!s.stage || s.saving}
              title="新建项目"
              aria-label="新建项目"
            >
              <Plus size={17} />
              <span>新建项目</span>
            </button>
          )}
          <button className="project-link" onClick={() => show('projects')} aria-label="我的项目">
            <FolderOpen size={17} />
            <span>我的项目</span>
          </button>
          <button onClick={() => show('help')} aria-label="使用指南" title="使用指南">
            <CircleHelp size={20} />
          </button>
        </nav>
      </header>
      {!editing && (
        <main className="intro">
          <h1>
            把想法变成
            <span>
              应用
              <svg viewBox="0 0 150 16" aria-hidden="true">
                <path fill="#ff8748" d="M2 13Q49 -2 129 5Q144 6 149 9Q138 9 124 10Q67 6 5 16Z" />
              </svg>
            </span>
          </h1>
          <p>用一句话生成应用，在预览里直接编辑组件和文字</p>
          <Composer studio={s} />
          <ErrorNotice studio={s} />
          {!s.stage && (
            <div className="example-row">
              <button className="try-example" disabled={!s.ready} onClick={() => s.openExample('trip')}>
                <Layers size={16} /> 体验 React 编辑 · 旅伴分账 <ArrowUpRight size={14} />
              </button>
              <button className="try-example" disabled={!s.ready} onClick={() => s.openExample('focus')}>
                <CirclePlay size={16} /> 体验 AI 生成示例 · 今日专注 <ArrowUpRight size={14} />
              </button>
            </div>
          )}
          {s.memory && <p className="memory">浏览器存储不可用，刷新后将丢失记录。</p>}
        </main>
      )}
      <Workspace studio={s} history={() => show('history')} />
      <dialog
        ref={modal}
        onClick={(event) => {
          if (event.target === modal.current) close()
        }}
        aria-labelledby="panel-title"
      >
        <div className="modal-card">
          <div className="modal-head">
            <h2 id="panel-title">{panels[panel]}</h2>
            <button aria-label="关闭" onClick={close}>
              <X size={20} />
            </button>
          </div>
          {panel === 'help' && (
            <div className="guide">
              <h3>从一句话开始</h3>
              <p>选择一个示例，或直接输入需求，按回车生成。用 Shift + 回车换行。</p>
              <p>
                「旅伴分账」是可编辑的 React 模板。「今日专注」保留了 gpt-6.3-astra
                实际生成的两个版本，附带今天的两次示例记录。打开示例不会调用模型。
              </p>
              {!editing && (
                <button
                  className="try-example"
                  disabled={!s.ready || !!s.stage}
                  onClick={() => {
                    close()
                    void s.openExample('score')
                  }}
                >
                  <CirclePlay size={16} /> 体验旧版 HTML 示例 · 羽毛球积分榜 <ArrowUpRight size={14} />
                </button>
              )}
              <h3>选择生成方式</h3>
              <p>
                本地规则支持旅行分账、记账、清单、习惯打卡和计时器。可继续修改标题、主色或增添筛选等功能。
                {s.service.enabled
                  ? 'AI 新项目使用 Vite + React + TypeScript。需求与当前代码将发送给模型服务，旧项目沿用原格式。'
                  : 'AI 模式需先在服务端配置模型和访问权限。'}
              </p>
              <h3>带着记录继续改</h3>
              <p>
                先在记账本添加两笔记录，再输入「增加总支出」。点击历史版本即可切换代码，已有记录会保留。
              </p>
              <h3>点选修改与导出</h3>
              <p>
                点底部「编辑组件」，选择按钮等元素调整颜色、字号、粗细和圆角，也可在对话中描述修改。点「修改文字」后直接点击静态文案，回车保存，Esc
                取消。动态数字与记录请在应用内修改。两种直接编辑都不消耗模型额度。
              </p>
              <p>
                「代码」可浏览项目文件。「导出应用」下载不含记录的源码 ZIP。React 工程解压后执行 npm
                install 和 npm run dev。旧版或本地规则项目解压后直接打开 index.html。
              </p>
              <h3>数据留在哪里？</h3>
              <p>
                项目与记录保存在当前浏览器。清除站点数据或结束隐私会话后将丢失。请使用演示数据，避免输入敏感信息。
              </p>
            </div>
          )}
          {panel === 'projects' && (
            <>
              <p>
                {s.memory
                  ? '内存模式，刷新后将丢失记录。'
                  : '保存在当前浏览器，最近修改的项目排在前面。'}
              </p>
              <button
                disabled={!!s.stage || s.saving}
                className="new"
                onClick={() => {
                  s.home()
                  close()
                }}
              >
                <Plus size={16} />
                新建项目
              </button>
              {!s.list.length && (
                <div className="empty">
                  <Layers size={31} />
                  还没有项目，生成后会自动存到这里。
                </div>
              )}
              {s.list.map((item) => (
                <div key={item.id} className="item">
                  <button
                    className="item-main"
                    disabled={!!s.stage}
                    onClick={() => {
                      if (item.id !== s.project?.id) void s.open(item)
                      close()
                    }}
                  >
                    <b>{activeVersion(item).artifact.title}</b>
                    <small>
                      {date(item.updated)} · {item.versions.length} 个版本 · {item.records.length} 条记录
                    </small>
                  </button>
                  {removing === item.id ? (
                    <>
                      <button
                        className="danger"
                        onClick={() => {
                          void s.remove(item)
                          setRemoving('')
                        }}
                        disabled={!!s.stage || s.saving}
                      >
                        确认删除
                      </button>
                      <button onClick={() => setRemoving('')}>取消</button>
                    </>
                  ) : (
                    <button aria-label="删除项目" onClick={() => setRemoving(item.id)}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
          {panel === 'history' && p && (
            <>
              <p>切换版本仅恢复代码，保留当前记录。</p>
              {p.versions
                .map((v, i) => (
                  <button
                    className="item"
                    key={v.id}
                    disabled={p.active === v.id || !!s.stage}
                    onClick={() => {
                      void s.open(p, v.id)
                      close()
                    }}
                  >
                    <span className="item-main">
                      <b>
                        V{i + 1} · {v.artifact.title}
                      </b>
                      <small>
                        {date(v.created)} · {v.prompt}
                      </small>
                    </span>
                    {p.active === v.id ? <Check size={17} /> : <ArrowUpRight size={17} />}
                  </button>
                ))
                .reverse()}
            </>
          )}
        </div>
      </dialog>
    </div>
  )
}
