import { artifactSchema, validateArtifact, type Project, type Version } from './contracts'
import scores from './showcase.json'
import focus from './focus.json'

// Bundled source snapshots from a real generation. Always identify replayed examples.
export function showcase(kind: 'focus' | 'score', date = new Date()): Project {
  const now = date.getTime()
  const first = crypto.randomUUID()
  const second = crypto.randomUUID()
  const isFocus = kind === 'focus'
  const snapshots = isFocus ? focus : scores
  const prompts = isFocus
    ? [
        '做一个精致的中文「今日专注」工作台，浅米色背景配森林绿，使用 React 组件拆分统计卡、进度环和操作区。显示今日完成番茄钟次数和每天 8 次的目标进度百分比，初始 0。点击「完成一次」加一，提供「撤销一次」，数据持久化。标题用 h1 写今日专注，移动端也要好看。',
        '保留当前计数、所有交互和布局，增加累计专注时长，按每次 25 分钟计算，显示数字和分钟为单位的总时长。',
      ]
    : [
        '做一个中文羽毛球积分榜，可输入选手名字和积分，按积分从高到低显示名次，支持加一分和删除。初始为空。柠檬绿配深蓝色，排版紧凑。',
        '保留已有积分和所有操作，顶部增加总积分和领先者姓名，给第一名加金色徽章。',
      ]
  const versions = snapshots.map((item, index): Version => ({
    id: index ? second : first,
    parent: index ? first : null,
    mode: 'cloud',
    engine: isFocus ? '示例 · gpt-6.3-astra' : '示例 · gpt-6.2-sol',
    created: now,
    prompt: prompts[index],
    artifact: validateArtifact(artifactSchema.parse(item)),
  }))
  return {
    id: crypto.randomUUID(),
    revised: 0,
    updated: now,
    active: second,
    versions,
    // Match the generated app's local calendar day, including in time zones ahead of UTC.
    records: isFocus
      ? [
          {
            id: crypto.randomUUID(),
            day: [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-'),
            count: 2,
          },
        ]
      : ['小林', '小齐', '小雨'].map((player, index) => ({
          id: crypto.randomUUID(),
          player,
          points: [7, 12, 10][index],
        })),
  }
}
