import type { Artifact } from './contracts'

// A fixed entrypoint distinguishes TSX projects from existing single-file snapshots.
export const reactRoot = '<div id="root" data-mori-react="1"></div>'

export function isReactArtifact(artifact: Pick<Artifact, 'html'>) {
  return artifact.html.trim() === reactRoot
}
