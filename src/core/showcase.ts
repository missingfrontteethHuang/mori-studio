import { artifactSchema, validateArtifact, type Project, type Version } from './contracts'
import snapshots from './showcase.json'

// Bundled source snapshots from a real generation. Always identify replayed examples.
export function showcase(): Project {
  const now = Date.now()
  const first = crypto.randomUUID()
  const second = crypto.randomUUID()
  const prompts = [
    '做一个中文羽毛球积分榜，可输入选手名字和积分，按积分从高到低显示名次，支持加一分和删除。初始为空。柠檬绿配深蓝色，排版紧凑。',
    '保留已有积分和所有操作，顶部增加总积分和领先者姓名，给第一名加金色徽章。',
  ]
  const versions = snapshots.map((item, index): Version => ({
    id: index ? second : first,
    parent: index ? first : null,
    mode: 'cloud',
    engine: '示例 · gpt-6.2-sol',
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
    records: ['小林', '小齐', '小雨'].map((player, index) => ({
      id: crypto.randomUUID(),
      player,
      points: [7, 12, 10][index],
    })),
  }
}
