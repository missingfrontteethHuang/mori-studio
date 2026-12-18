import { describe, expect, it } from 'vitest'
import { changedSources, reactSources } from '@/core/react-modules'
import { tripExample } from '@/core/trip-example'
import { showcase } from '@/core/showcase'

describe('可独立构建的 React 模块', () => {
  it('按依赖引用导入类型、Hook 和跨目录模块', () => {
    const files = reactSources(
      `import { useState as state, type ReactNode } from 'react'
import {api, type Row} from './storage'
type Props = { label: ReactNode }
const useItems = () => state<Row[]>(api.records)
const Card = ({ label }: Props) => <h1>{label}</h1>
function List() { const [rows] = useItems(); return <Card label={rows.length} /> }
export default function App() { return <List /> }`,
      '',
    )
    expect(files['src/components/Card.tsx']).toContain("import { type Props } from '../lib/types'")
    expect(files['src/hooks/useItems.tsx']).toContain("import { api, type Row } from '../storage'")
    expect(files['src/hooks/useItems.tsx']).toContain("import { useState as state } from 'react'")
    expect(files['src/components/List.tsx']).toContain("import { Card } from './Card'")
    expect(files['src/App.tsx']).not.toContain('useItems')
  })
  it('长单组件的线性状态初始化可以拆为独立 Hook', () => {
    const source = `import {useState} from 'react'
export default function App(){
  const [count, setCount] = useState(0)
  ${'// working with state\n'.repeat(198)}
  return <button onClick={()=>setCount(count+1)}>{count}</button>
}`
    const files = reactSources(source, '')
    expect(files['src/hooks/useAppState.tsx']).toContain('return { count, setCount }')
    expect(files['src/App.tsx']).toContain("import { useAppState } from './hooks/useAppState'")
    expect(files['src/App.tsx']).toContain('const { count, setCount } = useAppState()')
  })
  it('保留旧模块中不支持安全拆分的结构', () => {
    const source = 'let n = 2; export default function App(){return <h1>{n}</h1>}'
    expect(reactSources(source, '')['src/App.tsx']).toBe(source)
  })
  it('对比只报告所编辑的组件，并按完整规则拆开长样式表', () => {
    const a = tripExample().versions[0].artifact
    expect(changedSources(a, { ...a, js: a.js.replace('消费明细', '账单明细') })).toEqual([
      'src/components/ExpenseList.tsx',
    ])
    for (const { artifact } of showcase('focus').versions) {
      const files = reactSources(artifact.js, artifact.css)
      expect(Object.values(files).every((s) => s.split('\n').length <= 300)).toBe(true)
      const merged = files['src/App.css'].replace(
        /@import '\.\/(.+?)';/g,
        (_, name) => files['src/' + name],
      )
      expect(merged.replace(/\s+/g, '')).toBe(artifact.css.replace(/\s+/g, ''))
    }
  })
})
