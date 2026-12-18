import { handleGeneration, GET } from '@/server/handler'

export const runtime = 'nodejs'
export const maxDuration = 180
export { GET }

export function POST(request: Request) {
  return handleGeneration(request)
}
