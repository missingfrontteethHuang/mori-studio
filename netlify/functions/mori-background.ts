import { worker } from '../../src/server/jobs'

export default function background(request: Request) {
  return worker(request)
}
