import { parse } from '@babel/parser'
import type { ExportDefaultDeclaration, ImportDeclaration, Node, Statement } from '@babel/types'
import parseCss from 'postcss/lib/parse'

type Module = { parts: string[]; references: Set<string>; size: number }
type Binding = { file: string; type: boolean }
const entry = 'App.tsx'
const lines = (text: string) => text.split('\n').length

// Preserve module-level bindings, including references in JSX and type annotations.
// Generated code is parsed, never evaluated in the editor.
function references(node: Node, result: Set<string>) {
  const stack = [node]
  while (stack.length) {
    const current = stack.pop()!
    if (current.type === 'Identifier' || current.type === 'JSXIdentifier') result.add(current.name)
    for (const value of Object.values(current)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child && typeof child.type === 'string') stack.push(child)
      } else if (value && typeof value.type === 'string') stack.push(value)
    }
  }
}

function describe(statement: Statement) {
  const node = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
  if (!node) return null
  let name: string | undefined
  let callable = false
  const type = node.type === 'TSTypeAliasDeclaration' || node.type === 'TSInterfaceDeclaration'
  if (node.type === 'VariableDeclaration') {
    const [item] = node.declarations
    if (node.kind !== 'const' || node.declarations.length !== 1 || item.id.type !== 'Identifier')
      return null
    name = item.id.name
    callable = ['ArrowFunctionExpression', 'FunctionExpression', 'CallExpression'].includes(
      item.init?.type ?? '',
    )
  } else if (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration' || type) {
    name = node.id?.name
    callable = !type
  }
  if (!name || !/^[A-Za-z_$][\w$]*$/.test(name)) return null
  const file = type
    ? 'lib/types.ts'
    : callable && /^use[A-Z]/.test(name)
      ? 'hooks/' + name + '.tsx'
      : callable && /^[A-Z]/.test(name) && !/^[A-Z_\d]+$/.test(name)
        ? 'components/' + name + '.tsx'
        : 'lib/shared.tsx'
  return { name, type, file }
}

function relative(from: string, file: string) {
  const path = file.replace(/\.tsx?$/, '')
  if (!from.includes('/')) return './' + path
  const folder = from.split('/')[0] + '/'
  return path.startsWith(folder) ? './' + path.slice(folder.length) : '../' + path
}

function importsFor(
  file: string,
  refs: Set<string>,
  bindings: Map<string, Binding>,
  inputs: ImportDeclaration[],
  source: string,
) {
  const imports: string[] = []
  for (const declaration of inputs) {
    const path = declaration.source.value
    if (!declaration.specifiers.length) {
      if (file === entry) imports.push(source.slice(declaration.start!, declaration.end!))
      continue
    }
    const symbols: string[] = []
    const named: string[] = []
    for (const spec of declaration.specifiers) {
      if (!refs.has(spec.local.name)) continue
      const value = source.slice(spec.start!, spec.end!)
      if (spec.type === 'ImportSpecifier') named.push(value)
      else symbols.push(value)
    }
    if (named.length) symbols.push('{ ' + named.join(', ') + ' }')
    if (!symbols.length) continue
    const location = path === './storage' ? relative(file, 'storage') : path
    imports.push(
      'import ' +
        (declaration.importKind === 'type' ? 'type ' : '') +
        symbols.join(', ') +
        " from '" +
        location +
        "'",
    )
  }
  const dependencies = new Map<string, string[]>()
  for (const [name, binding] of bindings) {
    if (binding.file === file || !refs.has(name)) continue
    const names = dependencies.get(binding.file) ?? []
    names.push((binding.type ? 'type ' : '') + name)
    dependencies.set(binding.file, names)
  }
  for (const [path, names] of dependencies) {
    imports.push('import { ' + names.join(', ') + " } from '" + relative(file, path) + "'")
  }
  return imports
}

// For older single-component projects, lift a long, linear setup block into a
// hook only when all its bindings can be carried across the return boundary.
function separateSetup(source: string, main: ExportDefaultDeclaration) {
  const fn = main.declaration
  if (
    fn.type !== 'FunctionDeclaration' ||
    fn.async ||
    fn.generator ||
    fn.params.length ||
    fn.typeParameters ||
    fn.body.directives.length ||
    source.includes('useAppState') ||
    lines(source.slice(fn.start!, fn.end!)) < 185
  )
    return null
  const statements = fn.body.body
  const view = statements.at(-1)
  if (view?.type !== 'ReturnStatement' || !view.argument) return null
  const start = fn.body.start! + 1
  const setup = source.slice(start, view.start!)
  if (lines(setup) < 24 || !/\buse[A-Z]\w*\(/.test(setup)) return null
  const names: string[] = []
  for (const statement of statements.slice(0, -1)) {
    if (statement.type === 'FunctionDeclaration' && statement.id) names.push(statement.id.name)
    else if (statement.type === 'VariableDeclaration' && statement.kind === 'const') {
      for (const { id } of statement.declarations) {
        if (id.type === 'Identifier') names.push(id.name)
        else if (id.type === 'ArrayPattern') {
          for (const element of id.elements) {
            if (element && element.type !== 'Identifier') return null
            if (element) names.push(element.name)
          }
        } else return null
      }
    } else if (statement.type !== 'ExpressionStatement') return null
  }
  const refs = new Set<string>()
  references(view, refs)
  const used = names.filter((name) => refs.has(name))
  if (!used.length || used.includes('__proto__')) return null
  const props =
    used.length < 6 ? '{ ' + used.join(', ') + ' }' : '{\n    ' + used.join(',\n    ') + ',\n  }'
  return (
    source.slice(0, main.start!) +
    'function useAppState() {' +
    setup +
    'return ' +
    props +
    '\n}\n\n' +
    source.slice(main.start!, start) +
    '\n  const ' +
    props +
    ' = useAppState()\n  ' +
    source.slice(view.start!)
  )
}

function splitModule(source: string): Record<string, string> | null {
  const { program } = parse(source, { sourceType: 'module', plugins: ['typescript', 'jsx'] })
  const inputs: ImportDeclaration[] = []
  const modules = new Map<string, Module>()
  const bindings = new Map<string, Binding>()
  const main = program.body.find((n) => n.type === 'ExportDefaultDeclaration')
  if (!main || program.directives.length) return null
  const refactored = separateSetup(source, main)
  if (refactored) return splitModule(refactored)
  const rootName = main.declaration.type === 'Identifier' ? main.declaration.name : 'App'
  let offset = 0
  for (const statement of program.body) {
    const prefix = source.slice(offset, statement.start!).trim()
    const original = source.slice(statement.start!, statement.end!)
    offset = statement.end!
    if (statement.type === 'ImportDeclaration') {
      inputs.push(statement)
      continue
    }
    if (statement.type === 'EmptyStatement') continue
    const binding = describe(statement)
    if (!binding && statement !== main) return null
    const root = !binding || binding.name === rootName
    let file = root ? entry : binding.file
    const size = lines(original)
    // Keep declarations and CSS rules intact, even near the preferred line limit.
    if (file.startsWith('lib/')) {
      const base = file
      let part = 1
      while ((modules.get(file)?.size ?? 0) > 0 && modules.get(file)!.size + size > 245) {
        file = base.replace('.', '-' + ++part + '.')
      }
    }
    if (binding && !root) {
      if (bindings.has(binding.name)) return null
      bindings.set(binding.name, { file, type: binding.type })
    }
    const mod: Module = modules.get(file) ?? { parts: [], references: new Set(), size: 0 }
    const exported = file !== entry && statement.type !== 'ExportNamedDeclaration'
    mod.parts.push((prefix ? prefix + '\n' : '') + (exported ? 'export ' : '') + original)
    mod.size += size + 2 + (prefix ? lines(prefix) : 0)
    references(statement, mod.references)
    modules.set(file, mod)
  }
  if (modules.size < 2) return null
  if (source.slice(offset).trim()) modules.get(entry)!.parts.push(source.slice(offset).trim())
  const files: Record<string, string> = {}
  for (const [file, mod] of modules) {
    const imports = importsFor(file, mod.references, bindings, inputs, source)
    files['src/' + file] = [imports.join('\n'), ...mod.parts].filter(Boolean).join('\n\n') + '\n'
  }
  return files
}

function styles(css: string) {
  const files: Record<string, string> = {}
  if (lines(css) <= 275) return files
  const nodes = parseCss(css).nodes
  let offset = 0
  const imports: string[] = []
  let previous = 0
  for (const node of nodes) {
    const end = node.source!.end!.offset
    if (previous > offset && lines(css.slice(offset, end)) > 240) {
      const name = 'styles/' + (imports.length ? 'layout-' + (imports.length + 1) : 'base') + '.css'
      files['src/' + name] = css.slice(offset, previous).trim() + '\n'
      imports.push("@import './" + name + "';")
      offset = previous
    }
    previous = end
  }
  if (imports.length) files['src/App.css'] = imports.join('\n') + '\n\n' + css.slice(offset).trimStart()
  return files
}

// The original module is still the edit/repair source. The tree, diffs and archive
// use the same deterministic projection. Preserve unusual old modules verbatim.
export function reactSources(js: string, css: string): Record<string, string> {
  const files = { 'src/App.tsx': js, 'src/App.css': css }
  try {
    Object.assign(files, splitModule(js))
  } catch {
    /* Older drafts may contain syntax outside the supported subset. */
  }
  try {
    Object.assign(files, styles(css))
  } catch {
    /* A CSS parse failure should not make a project impossible to export. */
  }
  return files
}

export function changedSources(
  before: { js: string; css: string } | null,
  after: { js: string; css: string },
) {
  const left = before ? reactSources(before.js, before.css) : {}
  const right = reactSources(after.js, after.css)
  return [...new Set([...Object.keys(left), ...Object.keys(right)])].filter(
    (key) => left[key] !== right[key],
  )
}
