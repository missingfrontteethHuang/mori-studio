// Bundle trusted dependencies once. User TSX is only executed in the preview iframe.
import { build } from 'esbuild'
await build({
  stdin: {
    contents: `
      import React from 'react'
      import * as jsx from 'react/jsx-runtime'
      import {createRoot} from 'react-dom/client'
      import {flushSync} from 'react-dom'
      export function mount(execute) {
        const exports = {}
        execute(exports, name => {
          if (name === 'react') return React
          if (name === 'react/jsx-runtime') return jsx
          if (name === './storage') return {api: window.api}
          if (name === './App.css') return {}
          throw new Error('Unsupported module')
        })
        const root = createRoot(document.getElementById('root'), {
          onUncaughtError(error) { window.reportError(error) }
        })
        flushSync(() => root.render(React.createElement(exports.default)))
      }
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' },
  format: 'iife',
  platform: 'browser',
  globalName: 'MoriReact',
  outfile: 'public/mori-react.js',
})
