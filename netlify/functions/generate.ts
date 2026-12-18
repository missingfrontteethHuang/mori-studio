import { GET, handleGeneration } from '../../src/server/handler'
import { enqueue, poll } from '../../src/server/jobs'

export const config = { path: '/api/generate' }

export default async function endpoint(
  request: Request,
  context: { ip: string; site: { url: string } },
) {
  process.env.MORI_NETLIFY = '1'
  const ticket = request.headers.get('x-mori-job')
  if (request.method === 'GET') return ticket ? poll(ticket, false) : GET(request)
  const origin = new URL(request.url).origin
  if (request.headers.get('origin') !== origin) return new Response(null, { status: 403 })
  if (ticket && request.method === 'DELETE') return poll(ticket, true)
  if (request.method !== 'POST') return new Response(null, { status: 405 })

  const headers = new Headers(request.headers)
  headers.set('x-mori-client-ip', context.ip || '')
  headers.set('host', new URL(origin).host)
  const safe = new Request(request, { headers })
  const destination = process.env.DEPLOY_URL || process.env.URL || context.site.url
  return handleGeneration(safe, (input, model) => enqueue(input, model, destination))
}
