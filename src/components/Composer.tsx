import { useRef, useEffect, useState } from 'react'
import {
  ArrowUp,
  UsersRound,
  MousePointer2,
  ChevronDown,
  Cpu,
  Check,
  Sparkles,
  Square,
  LoaderCircle,
  Wallet,
  Timer,
  Backpack,
  CalendarCheck,
  TriangleAlert,
  X,
} from 'lucide-react'
import type { Studio } from '@/browser/use-studio'

const examples = [
  {
    Icon: UsersRound,
    label: '旅行分账',
    text: '做一个多人旅行 AA 账本，添加同伴、选择垫付人并平均分摊。',
  },
  { Icon: Wallet, label: '随手记账', text: '做一个随手记账本，可以记录项目、金额和分类，并支持删除。' },
  { Icon: Backpack, label: '旅行清单', text: '做一个旅行清单，可以添加、勾选和删除行李物品。' },
  { Icon: Timer, label: '专注计时', text: '做一个 25 分钟的专注计时器，支持暂停和重置。' },
  {
    Icon: CalendarCheck,
    label: '习惯打卡',
    text: '做一个每日习惯打卡工具，可以添加习惯、打卡和查看连续天数。',
  },
]
export function Composer({ studio: s, small = false }: { studio: Studio; small?: boolean }) {
  const [dropdown, setDropdown] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) setDropdown(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdown(false)
    }
    if (dropdown) {
      document.addEventListener('pointerdown', close)
      document.addEventListener('keydown', esc)
    }
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [dropdown])
  function fill(text: string) {
    s.setError('')
    s.setPrompt(text)
    input.current?.focus()
  }
  useEffect(() => {
    if (small && s.target && s.screen === 'chat') input.current?.focus()
  }, [s.target, small, s.screen])
  const busy = !!s.stage
  const canCancel = busy && s.stage !== '正在保存'
  return (
    <div className={small ? 'composer small' : 'composer'}>
      <div className="input-box">
        {s.target && (
          <div className="picked" title={s.target.selector}>
            <MousePointer2 size={14} />
            <span>已选择 {s.target.tag}</span>
            <code>{s.target.selector}</code>
            <button
              title="清除选区"
              aria-label="清除选区"
              onClick={() => s.inspect(false)}
              disabled={busy}
            >
              <X size={14} />
            </button>
          </div>
        )}
        <textarea
          aria-label={small && !s.pending ? '描述修改需求' : '描述应用需求'}
          ref={input}
          disabled={busy}
          value={s.pending && busy ? '' : s.prompt}
          maxLength={800}
          onChange={(e) => {
            s.setPrompt(e.target.value)
            s.setError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
              e.preventDefault()
              void s.generate()
            }
          }}
          placeholder={
            s.pending && busy
              ? '应用生成后，可以继续提出修改…'
              : s.target
                ? '描述要对所选元素做的修改…'
                : small
                  ? '告诉 Mori 你想修改什么…'
                  : '描述你的想法，比如「帮我做一个旅行清单」'
          }
        />
        <div className="input-tools">
          <div className="mode-menu" ref={menu}>
            <button
              type="button"
              className="mode"
              aria-expanded={dropdown}
              onClick={() => setDropdown(!dropdown)}
              disabled={busy}
            >
              {s.mode === 'local' ? <Cpu size={16} /> : <Sparkles size={16} />}
              {s.mode === 'local' ? '本地规则' : s.service.model || 'AI 模型'}
              <ChevronDown size={14} />
            </button>
            {dropdown && (
              <div className="modes">
                <strong>生成方式</strong>
                <button
                  disabled={!s.service.enabled}
                  onClick={() => {
                    s.setMode('cloud')
                    setDropdown(false)
                  }}
                >
                  <Sparkles size={17} />
                  <span>
                    {s.service.model || 'AI 模型'}
                    <small>
                      {s.service.enabled
                        ? '生成 React + TypeScript 工程。需求和代码将发送给模型服务。'
                        : s.service.reason || '正在检查服务…'}
                    </small>
                  </span>
                  {s.mode === 'cloud' && <Check size={15} />}
                </button>
                <button
                  onClick={() => {
                    s.setMode('local')
                    setDropdown(false)
                  }}
                >
                  <Cpu size={17} />
                  <span>
                    本地规则<small>无需模型，支持分账、记账、清单、计时和打卡。</small>
                  </span>
                  {s.mode === 'local' && <Check size={15} />}
                </button>
              </div>
            )}
          </div>
          <div className="input-end">
            {busy ? (
              <span className="stage" role="status">
                <LoaderCircle size={15} />
                {s.stage}
              </span>
            ) : s.prompt.length > 650 ? (
              <span>{s.prompt.length}/800</span>
            ) : null}
            <button
              className="send"
              title={busy ? '停止生成' : small && !s.pending ? '提交修改' : '开始生成'}
              aria-label={busy ? '停止生成' : small && !s.pending ? '提交修改' : '开始生成'}
              disabled={busy ? !canCancel : !s.prompt.trim() || !s.ready || s.inspecting}
              onClick={() => (busy ? s.cancel() : s.generate())}
            >
              {busy ? (
                <Square size={15} fill="currentColor" />
              ) : (
                <ArrowUp size={small ? 19 : 23} strokeWidth={2.2} />
              )}
            </button>
          </div>
        </div>
      </div>
      {!small && !s.building && (
        <div className="examples">
          {examples.map(({ Icon, label, text }) => (
            <button key={label} disabled={busy} onClick={() => fill(text)}>
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function ErrorNotice({ studio: s }: { studio: Studio }) {
  return s.error ? (
    <div role="alert" className="error">
      <TriangleAlert size={16} />
      <span>{s.error}</span>
      <button aria-label="关闭提示" onClick={() => s.setError('')}>
        <X size={16} />
      </button>
    </div>
  ) : null
}
