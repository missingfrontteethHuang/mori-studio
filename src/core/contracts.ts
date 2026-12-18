import { z } from 'zod'

const fieldSchema = z
  .object({
    key: z.string(),
    type: z.enum(['string', 'number', 'boolean']),
    unit: z.string(),
  })
  .strict()
export const artifactSchema = z
  .object({
    title: z.string(),
    summary: z.string(),
    fields: z.array(fieldSchema),
    html: z.string(),
    css: z.string(),
    js: z.string(),
  })
  .strict()
export const targetSchema = z
  .object({
    tag: z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),
    selector: z
      .string()
      .min(1)
      .max(320)
      .regex(/^[a-zA-Z0-9_#>:(). -]+$/),
  })
  .strict()
export type ElementTarget = z.infer<typeof targetSchema>
export type RunStep = { label: string; detail?: string; failed?: boolean }
export const tokenUsageSchema = z.object({
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
})
export type TokenUsage = z.infer<typeof tokenUsageSchema>
export type BuildLog = { steps: RunStep[]; elapsed: number; target?: ElementTarget; usage?: TokenUsage }
export const requestSchema = z
  .object({
    requestId: z.string().min(1).max(80),
    prompt: z.string().trim().min(1).max(800),
    base: artifactSchema.nullable(),
    target: targetSchema.optional(),
    repair: z
      .object({
        failed: artifactSchema,
        errorKind: z.string().max(60),
        line: z.number().int().nonnegative().nullable(),
      })
      .strict()
      .optional(),
  })
  .strict()
export type Field = z.infer<typeof fieldSchema>
export type Artifact = z.infer<typeof artifactSchema>
export type GenerateRequest = z.infer<typeof requestSchema>
export type Row = { id: string } & Record<string, string | number | boolean>
export type Mode = 'local' | 'cloud'
export type Version = {
  id: string
  parent: string | null
  created: number
  prompt: string
  engine: string
  mode: Mode
  artifact: Artifact
  log?: BuildLog
}
export type Project = {
  id: string
  active: string
  revised: number
  updated: number
  versions: Version[]
  records: Row[]
}
export function activeVersion(project: Project) {
  const version = project.versions.find((v) => v.id === project.active)
  if (!version) throw new Error('当前版本不存在，请从项目列表选择其他版本。')
  return version
}
export function compatible(previous: Field[], next: Field[]) {
  return (
    previous.length === next.length &&
    previous.every((a) => next.some((b) => b.key === a.key && b.unit === a.unit && b.type === a.type))
  )
}
export function validateArtifact(value: Artifact) {
  const artifact = artifactSchema.parse(value)
  const { title, fields, summary, html } = artifact
  if (
    !title.trim() ||
    !html.trim() ||
    title.length > 100 ||
    summary.length > 600 ||
    new TextEncoder().encode(JSON.stringify(artifact)).length > 32768
  )
    throw new Error('页面为空或内容过长，请精简需求后重试。')
  const keys = new Set<string>()
  for (const field of fields) {
    if (
      !/^[a-zA-Z][a-zA-Z0-9_]{0,47}$/.test(field.key) ||
      ['id', 'prototype', 'constructor'].includes(field.key) ||
      keys.has(field.key) ||
      field.unit.length > 24
    )
      throw new Error('生成的数据字段无效，请重新生成。')
    keys.add(field.key)
  }
  return artifact
}
