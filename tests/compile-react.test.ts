import { describe, expect, it } from 'vitest'
import { transformApp } from '@/browser/compile-react'
import { tripExample } from '@/core/trip-example'
import { isReactArtifact } from '@/core/react-format'

describe('TSX preview', () => {
  it('identifies static labels without touching dynamic expressions and escapes', async () => {
    const input = `import {useState} from 'react'
      export default function App(){ const [n]=useState<number>(2)
      return <><h1>周末</h1><button><svg/>周末</button><p>{n}</p><p>{'文字'}</p></> }`
    const labels = new Set<string>()
    const compiled = await transformApp(input, labels)
    expect(compiled).toContain('react/jsx-runtime')
    expect(compiled).not.toContain('<number>')
    expect(
      [...labels]
        .map((key) => {
          const [start, end] = key.split(':').map(Number)
          return input.slice(start, end)
        })
        .sort(),
    ).toEqual(["{'文字'}", '周末', '周末'].sort())
  })
  it('compiles the example without embedding its business records', async () => {
    const example = tripExample()
    const app = example.versions[0].artifact
    expect(isReactArtifact(app)).toBe(true)
    expect(example.records).toHaveLength(11)
    const js = await transformApp(app.js)
    expect(js).not.toContain('洱海边的晚餐')
    expect(js).toContain('data-mori-source')
  })
  it.each([
    'import x from "lodash";',
    'import("remote");',
    'require("remote");',
    'const x=<b data-mori-source="0:2"/>;',
  ])('refuses invalid dependencies or reserved markers %s', async (prefix) => {
    await expect(
      transformApp(prefix + 'export default function App(){ return <h1>Hi</h1> }'),
    ).rejects.toThrow()
  })
})
