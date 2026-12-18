// Run after npm ci. The default target is GitHub Pages. Use MORI_BASE_PATH='' for a domain root.
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  lstatSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const basePath = process.env.MORI_BASE_PATH ?? '/mori-studio'
if (basePath && !/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(basePath)) {
  throw new Error('MORI_BASE_PATH 应为空或类似 /mori-studio 的路径，不带末尾斜杠。')
}
const work = mkdtempSync(join(tmpdir(), 'mori-static-'))
const output = join(root, 'dist-static')
try {
  // Stage only browser dependencies, public artwork and the single page. Omit API routes and .env*.
  const sources = [
    'next.config.ts',
    'package.json',
    'tsconfig.json',
    'public/mori.svg',
    'public/mori-react.js',
    'public/valley.webp',
    'src/app/globals.css',
    'src/app/layout.tsx',
    'src/app/page.tsx',
    'src/browser',
    'src/components',
    'src/core',
  ]
  for (const source of sources) {
    cpSync(join(root, source), join(work, source), {
      recursive: true,
      filter: (file) => !basename(file).startsWith('.') && !lstatSync(file).isSymbolicLink(),
    })
  }

  // Webpack resolves the external node_modules symlink without expanding the temporary project root.
  symlinkSync(join(root, 'node_modules'), join(work, 'node_modules'), 'junction')
  execFileSync(process.execPath, [join(work, 'node_modules/next/dist/bin/next'), 'build', '--webpack'], {
    cwd: work,
    stdio: 'inherit',
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      NEXT_IGNORE_INCORRECT_LOCKFILE: '1',
      MORI_STATIC_EXPORT: '1',
      NEXT_PUBLIC_MORI_BASE_PATH: basePath,
    },
  })

  const out = join(work, 'out')
  const page = readFileSync(join(out, 'index.html'), 'utf8')
  for (const resource of ['/_next/static/', '/mori.svg', '/valley.webp']) {
    if (!page.includes(basePath + resource)) throw new Error('缺少静态资源引用 ' + resource)
  }
  writeFileSync(join(out, '.nojekyll'), '')
  rmSync(output, { recursive: true, force: true })
  cpSync(out, output, { recursive: true })
  console.log('静态站点已生成到 dist-static/，部署路径为 ' + basePath + '/')
} finally {
  rmSync(work, { recursive: true, force: true })
}
