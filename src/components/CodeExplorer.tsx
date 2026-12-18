import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Atom,
  Braces,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  FileText,
  FileJson,
  Hash,
  PanelLeft,
  Search,
  X,
  FileType2,
  Palette,
} from 'lucide-react'
import type { Artifact } from '@/core/contracts'
import { isReactArtifact } from '@/core/react-format'
import { reactProject } from '@/core/react-project'
import { Highlight } from './Highlight'
import './code-explorer.css'

const basename = (path: string) => path.split('/').pop()!
function FileIcon({ path }: { path: string }) {
  const extension = path.split('.').pop()!
  const Icon =
    { tsx: Atom, ts: FileType2, js: Braces, css: Palette, md: FileText, json: FileJson }[extension] ||
    FileCode2
  return <Icon size={15} className={'icon-' + extension} />
}

type Branch = { folders: Map<string, Branch>; files: string[] }
const branch = (): Branch => ({ folders: new Map(), files: [] })

function tree(paths: string[]) {
  const root = branch()
  for (const path of paths.sort()) {
    let node = root
    for (const part of path.split('/').slice(0, -1)) {
      if (!node.folders.has(part)) node.folders.set(part, branch())
      node = node.folders.get(part)!
    }
    node.files.push(path)
  }
  return root
}

type DirectoryProps = {
  node: Branch
  name: string
  file: string
  open: (path: string) => void
  searching: boolean
}
function Directory({ node, name, file, open, searching }: DirectoryProps) {
  const [expanded, setExpanded] = useState(true)
  const visible = searching || expanded
  return (
    <div className="directory">
      <button aria-expanded={visible} onClick={() => setExpanded(!expanded)} disabled={searching}>
        {visible ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        {name}
      </button>
      {visible && (
        <div className="children">
          {Array.from(node.folders, ([folder, child]) => (
            <Directory
              key={folder}
              name={folder}
              node={child}
              file={file}
              open={open}
              searching={searching}
            />
          ))}
          {node.files.map((path) => (
            <button
              key={path}
              title={path}
              className="leaf"
              aria-current={path === file ? 'true' : undefined}
              onClick={() => open(path)}
            >
              <FileIcon path={path} />
              {basename(path)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function CodeExplorer({ artifact }: { artifact: Artifact }) {
  const files: Record<string, string> = useMemo(
    () =>
      isReactArtifact(artifact)
        ? reactProject(artifact)
        : { 'src/app.html': artifact.html, 'src/app.css': artifact.css, 'src/app.js': artifact.js },
    [artifact],
  )
  const first = Object.keys(files)[0]
  const [selected, select] = useState(first)
  const [tabs, setTabs] = useState([first])
  const file = files[selected] === undefined ? first : selected
  const openTabs = [...new Set([...tabs.filter((t) => t in files), file])]
  const [query, setQuery] = useState('')
  const filter = query.trim().toLowerCase()
  const paths = Object.keys(files).filter((path) => path.toLowerCase().includes(filter))
  const [visible, show] = useState(() => !window.matchMedia('(max-width:740px)').matches)
  const [numbers, setNumbers] = useState(true)
  const [label, setLabel] = useState('复制')
  const block = useRef<HTMLElement>(null)
  const currentTab = useRef<HTMLDivElement>(null)
  useEffect(() => {
    currentTab.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    setLabel('复制')
  }, [file, visible])
  function open(path: string) {
    setTabs([...new Set([...openTabs, path])])
    select(path)
    if (window.matchMedia('(max-width:740px)').matches) show(false)
  }
  function close(path: string) {
    const kept = openTabs.filter((t) => t !== path)
    if (file === path) select(kept[Math.max(0, openTabs.indexOf(file) - 1)])
    setTabs(kept)
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(files[file])
      setLabel('已复制')
    } catch {
      if (block.current) window.getSelection()?.selectAllChildren(block.current)
      setLabel('请手动复制')
    }
    setTimeout(() => setLabel('复制'), 1700)
  }
  const toggle = visible ? '收起文件目录' : '展开文件目录'
  const control = (
    <button aria-label={toggle} title={toggle} aria-expanded={visible} onClick={() => show(!visible)}>
      <PanelLeft size={17} />
    </button>
  )
  const source = files[file].replace(/\n$/, '')
  return (
    <div
      className="source"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (query) setQuery('')
          else show(false)
        }
      }}
    >
      {visible && (
        <>
          <button className="tree-shade" aria-label="关闭目录" onClick={() => show(false)} />
          <div className="project-tree" role="region" aria-label="项目文件">
            <div className="tree-search">
              {control}
              <label>
                <Search size={14} />
                <input
                  type="search"
                  placeholder="搜索文件"
                  aria-label="搜索文件"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
            </div>
            <div className="tree-scroll">
              {paths.length ? (
                <Directory node={tree(paths)} name="app" file={file} open={open} searching={!!filter} />
              ) : (
                <p>没有匹配的文件</p>
              )}
            </div>
          </div>
        </>
      )}
      <div className="code-panel">
        <div className="code-toolbar">
          {!visible && control}
          <div className="code-tabs">
            {openTabs.map((path) => (
              <div
                className={'code-tab' + (file === path ? ' active' : '')}
                key={path}
                ref={file === path ? currentTab : null}
              >
                <button title={path} aria-label={'切换到 ' + path} onClick={() => open(path)}>
                  <FileIcon path={path} />
                  {basename(path)}
                </button>
                {openTabs.length > 1 && (
                  <button aria-label={'关闭 ' + path} title="关闭文件" onClick={() => close(path)}>
                    <X size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            title="显示行号"
            aria-label="显示行号"
            aria-pressed={numbers}
            onClick={() => setNumbers(!numbers)}
          >
            <Hash size={16} />
          </button>
          <button title={label} aria-label={label} onClick={copy}>
            {label === '已复制' ? <Check size={16} /> : <Copy size={16} />}
            {label === '请手动复制' && label}
          </button>
        </div>
        <pre key={file} tabIndex={0}>
          {numbers && (
            <span className="line-numbers" aria-hidden="true">
              {source
                .split('\n')
                .map((_, i) => i + 1)
                .join('\n')}
            </span>
          )}
          <code ref={block}>
            <Highlight path={file} text={source} />
          </code>
        </pre>
        <div className="code-footer">
          <span>{file}</span>
          <span>{source.trimEnd().split('\n').length} 行</span>
        </div>
      </div>
    </div>
  )
}
