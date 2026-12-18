import { Check, ChevronDown, CircleAlert, Workflow, LoaderCircle } from 'lucide-react'
import type { BuildLog, RunStep } from '@/core/contracts'
import type { Studio } from '@/browser/use-studio'

function Steps({ steps }: { steps: RunStep[] }) {
  return (
    <ol className="steps">
      {steps.map(({ label, detail, failed }, i) => (
        <li key={i} className={failed ? 'failed' : ''}>
          {failed ? <CircleAlert size={14} /> : <Check size={14} />}
          <span>{label}</span>
          <small>{detail}</small>
        </li>
      ))}
    </ol>
  )
}
export function RunSummary({ log }: { log: BuildLog }) {
  return (
    <details className="trace">
      <summary>
        <Workflow size={14} />
        执行记录{' '}
        <span>
          {log.steps.length} 步 ·{' '}
          {log.elapsed < 1000 ? log.elapsed + ' ms' : (log.elapsed / 1000).toFixed(1) + ' s'}
        </span>
        <ChevronDown size={13} />
      </summary>
      <Steps steps={log.steps} />
      {log.usage && (
        <div className="usage">
          输入 {log.usage.inputTokens.toLocaleString('zh-CN')} · 输出{' '}
          {log.usage.outputTokens.toLocaleString('zh-CN')} tokens
          {log.steps.some((step) => step.failed) ? '（含修复）' : ''}
        </div>
      )}
    </details>
  )
}
export function Progress({ studio: s }: { studio: Studio }) {
  if (!s.building) return null
  return (
    <div className="progress">
      <Steps steps={s.steps} />
      <div className="receiving" role="status">
        <LoaderCircle size={14} />
        {s.stage}
        {s.draft && (
          <small>
            {s.draft.file} · {s.draft.count} 字符
          </small>
        )}
      </div>
      {s.draft?.content && <pre>{s.draft.content.split('\n').slice(-4).join('\n').slice(-155)}</pre>}
    </div>
  )
}
