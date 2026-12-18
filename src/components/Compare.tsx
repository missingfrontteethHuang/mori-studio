import { useMemo, useState } from 'react'
import { structuredPatch } from 'diff'
import type { Project, Version } from '@/core/contracts'
import { isReactArtifact } from '@/core/react-format'
import { reactProject } from '@/core/react-project'
import { FileDiff } from 'lucide-react'

export default function Compare({ project, version }: { project: Project; version: Version }) {
  const [against, setAgainst] = useState(
    version.parent ?? project.versions.find((v) => v.id !== version.id)?.id,
  )
  const base = project.versions.find((v) => v.id === against)!
  const patches = useMemo(() => {
    const sources = ({ artifact: a }: Version): Record<string, string> =>
      isReactArtifact(a)
        ? reactProject(a)
        : {
            'app.html': a.html,
            'app.css': a.css,
            'app.js': a.js,
            字段定义: JSON.stringify(a.fields, null, 2),
          }
    const left = sources(base)
    const right = sources(version)
    return [...new Set([...Object.keys(left), ...Object.keys(right)])].flatMap((name) => {
      const before = left[name] ?? ''
      const after = right[name] ?? ''
      if (before === after) return []
      const patch = structuredPatch(name, name, before, after, undefined, undefined, {
        context: 2,
        maxEditLength: 2000,
      })
      return [{ name, hunks: patch?.hunks }]
    })
  }, [base, version])
  return (
    <div className="changes">
      <div className="changes-head">
        <label>
          对比基准{' '}
          <select aria-label="对比基准" value={against} onChange={(e) => setAgainst(e.target.value)}>
            {project.versions.map(
              (val, i) =>
                val.id !== version.id && (
                  <option key={val.id} value={val.id}>
                    V{i + 1} · {val.artifact.title}
                  </option>
                ),
            )}
          </select>
        </label>
        <b>→ V{project.versions.indexOf(version) + 1}</b>
      </div>
      {!patches.length && <p className="empty">代码和字段没有变化</p>}
      {patches.map(({ name, hunks }) => (
        <section key={name}>
          <h3>
            <FileDiff size={16} />
            {name}
          </h3>
          {!hunks ? (
            <p>改动行数过多，请切到代码查看完整版。</p>
          ) : (
            hunks.map((h, i) => (
              <pre key={i}>
                <span className="lines">
                  @@ −{h.oldStart},{h.oldLines} +{h.newStart},{h.newLines} @@
                </span>
                {h.lines.map((line, n) => (
                  <span
                    key={n}
                    className={line.startsWith('+') ? 'ins' : line.startsWith('-') ? 'del' : ''}
                  >
                    {line}
                  </span>
                ))}
              </pre>
            ))
          )}
        </section>
      ))}
    </div>
  )
}
