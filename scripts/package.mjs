import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { strToU8, zipSync, unzipSync } from 'fflate'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root))
const output = new URL('deliverables/', root)
mkdirSync(output, { recursive: true })

// Pick source files explicitly. Never copy the working directory or environment files wholesale.
function collect(dir, pattern) {
  return readdirSync(new URL(dir + '/', root), { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .flatMap((entry) => {
      const path = dir + '/' + entry.name
      if (entry.isDirectory()) return collect(path, pattern)
      return entry.isFile() && pattern.test(entry.name) ? [path] : []
    })
}
const paths = [
  '.env.example',
  '.nvmrc',
  'netlify.toml',
  'netlify/functions/generate.ts',
  'netlify/functions/mori-background.ts',
  '.gitignore',
  '.prettierrc.json',
  '.vercelignore',
  'README.md',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'vitest.config.mts',
  'next.config.ts',
  'public/valley.webp',
  'public/mori.svg',
  'scripts/package.mjs',
  'scripts/build-static.mjs',
  'scripts/build-react.mjs',
  'src/core/showcase.json',
  'src/core/focus.json',
  'docs/live.png',
  'docs/focus.png',
  'scripts/verify-stream.mjs',
  'tests/browser.py',
  'tests/react-browser.py',
  'docs/react-trip.png',
  'docs/react-style.png',
  'docs/react-live.png',
  'docs/react-edited.png',
  'docs/file-tree.png',
  'docs/generating.png',
  'docs/项目说明与验收.md',
  'docs/workspace.png',
  'docs/phone.png',
  ...collect('src', /\.(tsx?|css)$/),
  ...collect('tests', /\.test\.ts$/),
].sort()

function save(name, bytes) {
  writeFileSync(new URL(name, output), bytes)
  console.log(name, bytes.length, 'bytes')
}
const zip = (files) => zipSync(files, { mtime: new Date(2020, 0, 1) })
const source = Object.fromEntries(paths.map((path) => ['mori/' + path, read(path)]))
save('Mori-source.zip', zip(source))

if (process.argv.includes('--bundle')) {
  const bytes = read('test-results/Mori-travel.zip')
  const sample = unzipSync(bytes)
  const expected = [
    'README.md',
    'index.html',
    'refresh.mjs',
    'runtime.js',
    'snapshot.js',
    'src/app.css',
    'src/app.html',
    'src/app.js',
    'src/app.json',
  ]
  assert.deepEqual(Object.keys(sample).sort(), expected)
  const text = (path) => Buffer.from(sample[path]).toString('utf8')
  const config = JSON.parse(text('src/app.json'))
  assert.deepEqual(Object.keys(config).sort(), ['fields', 'storageId', 'title'])
  const match = /^const snapshot = "([A-Za-z0-9+/=]+)"\n$/.exec(text('snapshot.js'))
  assert.ok(match)
  const decoded = JSON.parse(Buffer.from(match[1], 'base64').toString())
  assert.deepEqual(decoded, {
    ...config,
    html: text('src/app.html'),
    css: text('src/app.css'),
    js: text('src/app.js'),
  })
  assert.match(decoded.html, /data-kind="split".*data-settle="1"/)
  assert.match(decoded.css, /#193878 !important/)
  save('Mori-travel.zip', bytes)

  const overview = `# Mori · 本地交付

- [工作台使用说明](./mori/README.md) 介绍如何在 mori 目录执行 npm ci 和 npm run dev。
- [项目说明与验收](./mori/docs/项目说明与验收.md) 包含产品设计、三版演示、实测记录和后续计划。
- [独立分账应用](./travel/index.html) 可直接用 Chrome 打开。请保留整个 travel 目录。它由工作台本地规则生成，初次使用时账本为空。[应用说明](./travel/README.md) 包含源码修改方法。
- [在线工作台](https://mori-studio-ai.onrender.com/) 支持模型生成。今日专注、旅伴分账和本地规则均无需密钥。
`
  const bundle = { 'Mori/README.md': strToU8(overview) }
  for (const [name, data] of Object.entries(source)) bundle['Mori/' + name] = data
  for (const name of expected) bundle['Mori/travel/' + name] = sample[name]
  save('Mori-local.zip', zip(bundle))
}
