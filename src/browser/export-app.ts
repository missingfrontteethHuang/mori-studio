import { strToU8, zipSync } from 'fflate'
import type { Artifact } from '@/core/contracts'
import { guide, indexHtml, refreshScript, runtimeSource } from '@/core/export-runtime'
import { isReactArtifact } from '@/core/react-format'
import { reactProject } from '@/core/react-project'
import { loader } from './sandbox'

export function buildAppArchive(artifact: Artifact): Uint8Array {
  // The export is deliberately independent of the current project, records and chat.
  if (isReactArtifact(artifact)) {
    const files = reactProject(artifact, crypto.randomUUID())
    return zipSync(
      Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])),
    )
  }
  const { title, html, css, js } = artifact
  const config = {
    title,
    storageId: crypto.randomUUID(),
    fields: artifact.fields.map(({ key, type, unit }) => ({ key, type, unit })),
  }

  // A classic script is readable from file://. Its single Base64 literal is inert even
  // when a generated source file contains HTML closing tags or arbitrary JS strings.
  const bytes = strToU8(JSON.stringify({ ...config, html, css, js }))
  const encoded = btoa(String.fromCharCode(...bytes))
  return zipSync({
    'README.md': strToU8(guide),
    'index.html': strToU8(indexHtml),
    'runtime.js': strToU8(runtimeSource(loader('NONCE_PLACEHOLDER'))),
    'snapshot.js': strToU8(`const snapshot = "${encoded}"\n`),
    'refresh.mjs': strToU8(refreshScript),
    'src/app.html': strToU8(html),
    'src/app.css': strToU8(css),
    'src/app.js': strToU8(js),
    'src/app.json': strToU8(JSON.stringify(config, null, 2) + '\n'),
  })
}

export function downloadApp(artifact: Artifact): void {
  const bytes = buildAppArchive(artifact)
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/zip' })
  const link = document.createElement('a')
  const title = artifact.title
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} _-]+/gu, '')
    .trim()
    .slice(0, 48)
  link.download = `mori-${title || 'app'}.zip`
  link.href = URL.createObjectURL(blob)
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    // Keep the URL alive while the browser schedules its download.
    setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
  }
}
