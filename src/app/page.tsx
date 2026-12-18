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
import { Progress } from '@/components/Progress'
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
    if (s.error && p && window.matchMedia('(max-width: 740px)').matches) s.setScreen('chat')
  }, [s.error, p, s.setScreen])
  return (
    <div className={p ? 'editor' : 'home'}>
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
        {p && <span className="title">{activeVersion(p).artifact.title}</span>}
        <nav>
          {p && (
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
      {!p && (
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
          <p>用一句话描述，生成可以直接使用的小工具</p>
          <Composer studio={s} />
          <Progress studio={s} />
          <ErrorNotice studio={s} />
          {!s.stage && (
            <button className="try-example" disabled={!s.ready} onClick={s.openExample}>
              <CirclePlay size={16} /> 体验 AI 生成示例 · 羽毛球积分榜 <ArrowUpRight size={14} />
            </button>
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
                首页的羽毛球积分榜来自两次实际生成。点击即可创建带三名虚构选手的示例副本，无需等待模型。
              </p>
              <h3>选择生成方式</h3>
              <p>
                本地规则支持旅行分账、记账、清单、习惯打卡和计时器。可继续修改标题、主色或增添筛选等功能。
                {s.service.enabled
                  ? '切到 AI 模型后，需求与当前代码将发送给模型服务，支持更自由的创作。'
                  : 'AI 模式需先在服务端配置模型和访问权限。'}
              </p>
              <h3>带着记录继续改</h3>
              <p>
                先在记账本添加两笔记录，再输入「增加总支出」。点击历史版本即可切换代码，已有记录会保留。
              </p>
              <h3>点选修改与导出</h3>
              <p>
                点「选择元素」后，点选预览里的按钮，再输入「背景改成蓝色，白字，圆角
                16px」。用「对比」查看实际变化。点「导出应用」可下载当前版本的源码 ZIP，解压后打开
                index.html，无需安装依赖。导出不附带项目记录。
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
