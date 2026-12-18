import { useState } from 'react'
import {
  Bold,
  Check,
  ChevronRight,
  MessageSquareText,
  Palette,
  RotateCcw,
  SquareDashedMousePointer,
  Type,
  X,
} from 'lucide-react'
import type { Studio } from '@/browser/use-studio'
import type { SelectionStyle } from '@/browser/sandbox'
import './visual-tools.css'

type Props = { studio: Studio; editInChat: () => void }
const swatches = ['#1c2925', '#ffffff', '#1b785a', '#4e60d5', '#f3793a', '#ffd766']

function PaintRow({
  label,
  value,
  set,
}: {
  label: string
  value: string
  set: (value: string) => void
}) {
  const options = label === '背景色' ? ['transparent', ...swatches.slice(1)] : swatches
  return (
    <div className="ve-paint" role="group" aria-label={label + '设置'}>
      <span>{label}</span>
      <label className="ve-custom" title="自定义颜色">
        <i style={{ backgroundColor: value }} />
        <input
          type="color"
          aria-label={label}
          value={value === 'transparent' ? '#ffffff' : value}
          onChange={(event) => set(event.target.value)}
        />
        {value === 'transparent' ? '透明' : value.toUpperCase()}
      </label>
      <div className="ve-palette">
        {options.map((color) => {
          const name = color === 'transparent' ? '透明' : color.toUpperCase()
          return (
            <button
              type="button"
              key={color}
              title={name}
              aria-label={label + ' ' + name}
              aria-pressed={value.toLowerCase() === color}
              onClick={() => set(color)}
            >
              <i style={{ backgroundColor: color }} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

function StylePanel({ studio: s, editInChat, original }: Props & { original: SelectionStyle }) {
  const [style, setStyle] = useState(original)
  const [minimized, setMinimized] = useState(false)
  const changes = (next: SelectionStyle) =>
    [
      next.color !== original.color && '文字改成 ' + next.color,
      next.background !== original.background &&
        '背景改成 ' + (next.background === 'transparent' ? '透明' : next.background),
      next.size !== original.size && '字号 ' + next.size + 'px',
      next.radius !== original.radius && '圆角 ' + next.radius + 'px',
      next.bold !== original.bold && (next.bold ? '加粗' : '取消加粗'),
    ]
      .filter(Boolean)
      .join('，')
  const valid = (next: SelectionStyle) =>
    (next.size === original.size ||
      (Number.isInteger(next.size) && next.size >= 8 && next.size <= 128)) &&
    (next.radius === original.radius ||
      (Number.isInteger(next.radius) && next.radius >= 0 && next.radius <= 999))
  function update(patch: Partial<SelectionStyle>) {
    const next = { ...style, ...patch }
    setStyle(next)
    if (valid(next)) s.previewStyle(changes(next))
  }
  const edits = changes(style)
  if (minimized)
    return (
      <div className="ve-dock ve-float">
        <button onClick={() => setMinimized(false)}>
          <Palette size={17} />
          组件样式
        </button>
        <button title="清除选区" aria-label="结束编辑" onClick={() => s.inspect(false)}>
          <X size={16} />
        </button>
      </div>
    )
  return (
    <form
      className={'ve-panel ve-float' + (original.bottomHalf ? ' ve-above' : '')}
      aria-label="组件样式"
      onSubmit={(event) => {
        event.preventDefault()
        if (edits && valid(style)) s.applyStyle(edits)
      }}
    >
      <div className="ve-head">
        <Palette size={16} />
        <strong>组件样式</strong>
        <code title={s.target?.selector}>{s.target?.tag}</code>
        <button type="button" onClick={() => s.inspect(true, 'component')}>
          <SquareDashedMousePointer size={14} />
          重新选择
        </button>
      </div>
      <PaintRow label="文字颜色" value={style.color} set={(color) => update({ color })} />
      <PaintRow label="背景色" value={style.background} set={(background) => update({ background })} />
      <div className="ve-metrics">
        {(['size', 'radius'] as const).map((key) => {
          const label = key === 'size' ? '字号' : '圆角'
          return (
            <label key={key}>
              {label}
              <span>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={label}
                  min={style[key] === original[key] ? undefined : key === 'size' ? 8 : 0}
                  max={style[key] === original[key] ? undefined : key === 'size' ? 128 : 999}
                  required
                  value={Number.isNaN(style[key]) ? '' : style[key]}
                  onChange={(event) => update({ [key]: event.target.valueAsNumber })}
                />
                px
              </span>
            </label>
          )
        })}
        <button
          type="button"
          aria-pressed={style.bold}
          onClick={() => update({ bold: !style.bold })}
          title="加粗"
          aria-label="加粗"
        >
          <Bold size={16} />
        </button>
      </div>
      <div className="ve-footer">
        {edits ? (
          <button type="button" onClick={() => update(original)}>
            <RotateCcw size={14} />
            重置
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMinimized(true)
              editInChat()
            }}
          >
            <MessageSquareText size={15} />
            在对话中修改
          </button>
        )}
        <button type="button" onClick={() => s.inspect(false)}>
          取消
        </button>
        <button type="submit" disabled={!edits || !valid(style)}>
          <Check size={14} />
          应用
        </button>
      </div>
    </form>
  )
}

export function EditGuidance({ studio: s }: { studio: Studio }) {
  const text = s.inspectionMode === 'text'
  return (
    <div className="ve-hint">
      {text ? <Type size={15} /> : <SquareDashedMousePointer size={15} />}
      <span role="status">
        {text ? '点击静态文字，按回车或点空白处保存' : '点选预览中的组件，调整外观或发起对话'}
      </span>
      <button
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => s.inspect(false)}
        aria-label="取消"
        title="取消选择（Esc）"
      >
        取消 <kbd>Esc</kbd>
      </button>
    </div>
  )
}

export function VisualTools({ studio: s, editInChat }: Props) {
  const [folded, setFolded] = useState(false)
  if (s.stage || s.inspecting) return null
  if (s.target && s.selectionStyle)
    return (
      <StylePanel
        key={s.target.selector}
        original={s.selectionStyle}
        studio={s}
        editInChat={editInChat}
      />
    )
  if (folded)
    return (
      <div className="ve-dock ve-float ve-folded">
        <button title="展开编辑工具" aria-label="展开编辑工具" onClick={() => setFolded(false)}>
          <Palette size={18} />
        </button>
      </div>
    )
  return (
    <div className="ve-dock ve-float" role="group" aria-label="可视化编辑">
      <button onClick={() => s.inspect(true, 'component')} title="选择组件，调整颜色、字号与圆角">
        <SquareDashedMousePointer size={17} />
        编辑组件
      </button>
      <button onClick={() => s.inspect(true, 'text')} title="点击预览中的文字，直接修改">
        <Type size={17} />
        修改文字
      </button>
      <button title="收起编辑工具" aria-label="收起编辑工具" onClick={() => setFolded(true)}>
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
