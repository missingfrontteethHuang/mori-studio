import { useEffect, useState } from 'react'
import { Clock3, Monitor, Pause, TriangleAlert } from 'lucide-react'
import type { Studio } from '@/browser/use-studio'
import './first-preview.css'

function Elapsed() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <span>
      <Clock3 size={14} />
      已用 {seconds} 秒
    </span>
  )
}

export function FirstPreview({ studio: s }: { studio: Studio }) {
  const Icon = s.building ? Monitor : s.error ? TriangleAlert : Pause
  return (
    <div className="first-preview">
      <div>
        <div className="wireframe" aria-hidden="true">
          <div className="window-head">
            <i />
            <i />
            <i />
          </div>
          <div className="wire-body">
            <div className="wire-lines">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="wire-detail">
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <span>
            <Icon size={22} />
          </span>
        </div>
        <h2>{s.building ? s.stage : s.error ? '暂未生成应用' : '已停止生成'}</h2>
        <p>{s.building ? '预览就绪后会自动显示在这里' : '回到对话中修改需求，或直接重试'}</p>
        {s.building && (
          <div className="build-meta">
            <Elapsed />
            {s.draft && (
              <span>
                {s.draft.file} · {s.draft.count.toLocaleString('zh-CN')} 字符
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
