import type { Node } from '@babel/types'

let runtime: Promise<string> | undefined
function loadRuntime() {
  return (runtime ??= fetch((process.env.NEXT_PUBLIC_MORI_BASE_PATH || '') + '/mori-react.js', {
    signal: AbortSignal.timeout(18000),
  })
    .then(async (response) => {
      if (!response.ok) throw new Error('React runtime unavailable')
      const script = await response.text()
      if (!script.includes('var MoriReact=')) throw new Error('Invalid React runtime')
      return script
    })
    .catch(() => {
      runtime = undefined
      throw new Error('React 运行库加载失败，请检查网络后重新打开。')
    }))
}

const supported = new Set(['react', './storage', './App.css'])
// Ranges point into the original TSX. They are only added to the disposable preview.
export async function transformApp(source: string, locations = new Set<string>()) {
  const [{ parse }, { transform }] = await Promise.all([import('@babel/parser'), import('sucrase')])
  const file = parse(source, { sourceType: 'module', plugins: ['typescript', 'jsx'] })
  const additions: [number, string][] = []
  const nodes: Node[] = [file.program]
  let hasDefault = false
  while (nodes.length) {
    const node = nodes.pop()!
    if (node.type === 'ExportDefaultDeclaration') hasDefault = true
    if (
      (node.type === 'ImportDeclaration' && !supported.has(node.source.value)) ||
      node.type === 'ExportAllDeclaration' ||
      (node.type === 'ExportNamedDeclaration' && node.source) ||
      node.type === 'ImportExpression' ||
      node.type === 'Import' ||
      node.type === 'TSImportEqualsDeclaration' ||
      (node.type === 'CallExpression' &&
        node.callee.type === 'Identifier' &&
        node.callee.name === 'require')
    )
      throw new SyntaxError('仅支持 React 和项目自带的存储模块。')
    if (node.type === 'JSXAttribute' && node.name.name === 'data-mori-source')
      throw new SyntaxError('编辑器定位属性不可由项目设置。')
    if (node.type === 'JSXElement') {
      const { openingElement: opening, children } = node
      const visible = children.filter(
        (child) => child.type !== 'JSXElement' && (child.type !== 'JSXText' || child.value.trim()),
      )
      const [child] = visible
      if (
        opening.name.type === 'JSXIdentifier' &&
        /^[a-z]/.test(opening.name.name) &&
        visible.length === 1 &&
        (child.type === 'JSXText' ||
          (child.type === 'JSXExpressionContainer' && child.expression.type === 'StringLiteral'))
      ) {
        const location = child.start + ':' + child.end
        locations.add(location)
        additions.push([opening.name.end!, ' data-mori-source="' + location + '"'])
      }
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const item of value) if (item && typeof item.type === 'string') nodes.push(item)
      } else if (value && typeof value.type === 'string') nodes.push(value)
    }
  }
  if (!hasDefault) throw new SyntaxError('App.tsx 缺少默认导出的 React 组件。')
  let tagged = source
  for (const [index, attribute] of additions.sort(([a], [b]) => b - a)) {
    tagged = tagged.slice(0, index) + attribute + tagged.slice(index)
  }
  return transform(tagged, {
    transforms: ['typescript', 'jsx', 'imports'],
    jsxRuntime: 'automatic',
    production: true,
    filePath: 'src/App.tsx',
  }).code
}

export class RuntimeLoadError extends Error {}
export async function compileReact(source: string, locations?: Set<string>) {
  const [library, code] = await Promise.all([
    loadRuntime().catch((error: Error) => {
      throw new RuntimeLoadError(error.message)
    }),
    transformApp(source, locations),
  ])
  // Return a string, never evaluate generated code in the workbench.
  return library + '\n;MoriReact.mount(function(exports,require){\n' + code + '\n});'
}
